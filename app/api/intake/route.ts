import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { z } from "zod";
import { createKitRequest, getKitRequestByOrder, getOrder, logEvent } from "@/lib/db";
import { notifyAdmin } from "@/lib/email/send";
import { env, useMock } from "@/lib/env";
import { runResearchPipeline } from "@/lib/research/pipeline";
import { verifySignedId } from "@/lib/signed-links";
import { SLA_HOURS, type IntakeData } from "@/lib/types";

const Intake = z.object({
  full_name: z.string().min(2).max(120),
  property_name: z.string().max(160).optional().default(""),
  street_address: z.string().min(3).max(200),
  unit: z.string().max(40).optional().default(""),
  city: z.string().min(1).max(100),
  state: z.string().length(2),
  zip: z.string().regex(/^\d{5}$/),
  bedrooms: z.coerce.number().min(0).max(10),
  bathrooms: z.coerce.number().min(1).max(8),
  landlord_type: z.enum(["large_pm", "small_landlord", "individual_owner"]),
  manager_name: z.string().max(120).optional().default(""),
  manager_email: z.string().email().optional().or(z.literal("")).default(""),
  current_rent: z.coerce.number().min(200).max(25000),
  proposed_rent: z.coerce.number().min(200).max(30000),
  fee_changes: z.string().max(500).optional().default(""),
  lease_start: z.string().min(4),
  renewal_deadline: z.string().min(4),
  payment_history: z.enum(["never_late", "occasionally_late"]),
  tenant_strengths: z.string().max(2000).optional().default(""),
  tone: z.enum(["professional", "firm", "friendly"]),
});

export async function POST(req: NextRequest) {
  const fd = await req.formData();
  const orderId = String(fd.get("orderId") || "");
  const token = String(fd.get("token") || "");
  if (!verifySignedId(orderId, "order", token)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const order = await getOrder(orderId);
  if (!order || order.status !== "paid" || order.product !== "kit") {
    return NextResponse.json({ error: "order not found" }, { status: 404 });
  }
  const existing = await getKitRequestByOrder(order.id);
  if (existing?.intake) {
    return NextResponse.json({ ok: true, kitId: existing.id, already: true });
  }

  const raw: Record<string, unknown> = {};
  for (const [k, v] of fd.entries()) {
    if (typeof v === "string") raw[k] = v;
  }
  const parsed = Intake.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return NextResponse.json(
      { error: `${issue?.path.join(".")}: ${issue?.message}` },
      { status: 400 }
    );
  }

  // Optional renewal-letter upload
  let renewalLetterUrl: string | undefined;
  const file = fd.get("renewal_letter");
  if (file instanceof File && file.size > 0 && file.size <= 15 * 1024 * 1024) {
    const ext = (file.name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "");
    const buf = Buffer.from(await file.arrayBuffer());
    if (useMock.db()) {
      const dir = path.join(process.cwd(), ".mockdata", "uploads");
      await fs.mkdir(dir, { recursive: true });
      const p = path.join(dir, `${order.id}.${ext}`);
      await fs.writeFile(p, buf);
      renewalLetterUrl = `mock://${p}`;
    } else {
      const { supabaseAdmin } = await import("@/lib/supabase/server");
      const key = `renewal-letters/${order.id}.${ext}`;
      const { error } = await supabaseAdmin()
        .storage.from("kits")
        .upload(key, buf, { contentType: file.type, upsert: true });
      if (!error) renewalLetterUrl = key;
    }
  }

  const intake: IntakeData = { ...parsed.data, renewal_letter_url: renewalLetterUrl };
  const slaDeadline = new Date(Date.now() + SLA_HOURS * 3600 * 1000).toISOString();

  const kit = await createKitRequest({
    order_id: order.id,
    intake,
    research: {},
    letter_text: null,
    letter_versions: [],
    status: "research_pending",
    sla_deadline: slaDeadline,
    delivered_at: null,
    rent_regulated: order.rent_regulated,
    validator_flags: [],
  });

  await logEvent("intake_completed", {
    leadId: order.lead_id,
    payload: { orderId: order.id, kitId: kit.id },
  });

  await notifyAdmin(
    `New kit request — due ${new Date(slaDeadline).toLocaleString()}`,
    `<p>New kit request <strong>${kit.id}</strong> for ${intake.full_name} (${order.email}).</p>
     <p>${intake.street_address}${intake.unit ? " #" + intake.unit : ""}, ${intake.city}, ${intake.state} ${intake.zip}</p>
     <p>Rent $${intake.current_rent} → $${intake.proposed_rent}${order.rent_regulated ? " · <strong>RENT-REGULATED ZIP — review care</strong>" : ""}</p>
     <p><a href="${env.baseUrl()}/admin/requests/${kit.id}">Open in admin</a></p>`
  );

  // Kick off research (Stages A–D) without blocking the response.
  runResearchPipeline(kit.id).catch((e) =>
    console.error(`[pipeline] failed for kit ${kit.id}`, e)
  );

  return NextResponse.json({ ok: true, kitId: kit.id });
}
