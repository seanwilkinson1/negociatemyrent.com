import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClaim, getKitRequestByOrder, getOrderByEmail, listClaims, logEvent } from "@/lib/db";
import { emails } from "@/lib/email/templates";
import { notifyAdmin } from "@/lib/email/send";
import { env } from "@/lib/env";
import { GUARANTEE } from "@/lib/types";

const Body = z.object({
  email: z.string().email(),
  proposedIncrease: z.number().min(0).max(20000),
  finalIncrease: z.number().min(0).max(20000),
  evidenceText: z.string().max(8000).optional().default(""),
  sentLetterConfirmed: z.boolean(),
});

export async function POST(req: NextRequest) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Check your inputs" }, { status: 400 });
  const d = parsed.data;

  const order = await getOrderByEmail(d.email);
  if (!order) {
    return NextResponse.json(
      { error: "No Kit order found for that email. The guarantee covers the full Kit only — check the email you used at checkout." },
      { status: 404 }
    );
  }
  if (order.status === "refunded") {
    return NextResponse.json({ error: "This order has already been refunded." }, { status: 409 });
  }

  const existing = (await listClaims()).find((c) => c.order_id === order.id);
  if (existing) {
    return NextResponse.json(
      { error: "A claim already exists for this order (one claim per order). We'll be in touch about it." },
      { status: 409 }
    );
  }

  const kit = await getKitRequestByOrder(order.id);
  const deliveredAt = kit?.delivered_at ? new Date(kit.delivered_at) : null;
  const withinWindow =
    !!deliveredAt &&
    Date.now() - deliveredAt.getTime() <= GUARANTEE.claimWindowDays * 24 * 3600 * 1000;

  // Eligible when the landlord did NOT cut the increase by ≥25%:
  // finalIncrease > proposedIncrease × 0.75
  const reductionShortfall = d.finalIncrease > d.proposedIncrease * (1 - GUARANTEE.reductionThreshold);
  const eligibleAuto = reductionShortfall && withinWindow && d.sentLetterConfirmed;

  const claim = await createClaim({
    order_id: order.id,
    evidence_url: null,
    evidence_text: d.evidenceText || null,
    proposed_increase: d.proposedIncrease,
    final_increase: d.finalIncrease,
    sent_letter_confirmed: d.sentLetterConfirmed,
    eligible_auto: eligibleAuto,
    status: "pending",
    resolution_note: null,
  });

  await logEvent("claim_submitted", {
    leadId: order.lead_id,
    payload: { claimId: claim.id, orderId: order.id, eligibleAuto },
  });
  await emails.claimReceived(order.email, claim.id);
  await notifyAdmin(
    `Guarantee claim ${eligibleAuto ? "(auto-eligible)" : "(needs scrutiny)"}`,
    `<p>Claim <strong>${claim.id}</strong> on order ${order.id} (${order.email}).</p>
     <p>Proposed increase $${d.proposedIncrease} → final $${d.finalIncrease}. Sent letter: ${d.sentLetterConfirmed ? "yes" : "no"}. Within window: ${withinWindow ? "yes" : "no"}.</p>
     <p><a href="${env.baseUrl()}/admin/claims">Review claims</a></p>`
  );

  return NextResponse.json({ ok: true, claimId: claim.id });
}
