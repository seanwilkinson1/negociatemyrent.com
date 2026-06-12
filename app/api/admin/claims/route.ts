import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { addSavings, getClaim, getOrder, logEvent, updateClaim, updateOrder } from "@/lib/db";
import { emails } from "@/lib/email/templates";
import { refundPayment, stripeIsMock } from "@/lib/stripe";
import { sendServerEvent } from "@/lib/tracking/server";
import type { AttributionData } from "@/lib/tracking/attribution";

export async function POST(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { claimId, action, note } = await req.json().catch(() => ({}));
  if (typeof claimId !== "string" || !["approve", "deny"].includes(action)) {
    return NextResponse.json({ error: "claimId and action (approve|deny) required" }, { status: 400 });
  }

  const claim = await getClaim(claimId);
  if (!claim) return NextResponse.json({ error: "claim not found" }, { status: 404 });
  if (claim.status !== "pending") {
    return NextResponse.json({ error: `claim already ${claim.status}` }, { status: 409 });
  }
  const order = await getOrder(claim.order_id);
  if (!order) return NextResponse.json({ error: "order missing" }, { status: 500 });

  if (action === "approve") {
    if (!stripeIsMock() && order.stripe_payment_intent) {
      const result = await refundPayment(order.stripe_payment_intent);
      if (!result.ok) {
        return NextResponse.json({ error: `Stripe refund failed: ${result.error}` }, { status: 502 });
      }
    }
    await updateOrder(order.id, { status: "refunded" });
    await updateClaim(claim.id, { status: "approved", resolution_note: note || "approved — refund issued" });
    await emails.claimApproved(order.email, claim.id);
    void sendServerEvent({
      name: "claim_approved",
      eventId: `refund:${order.id}`,
      email: order.email,
      valueCents: order.amount_total,
      attribution: (order.attribution as AttributionData | null) ?? null,
    });
    await logEvent("claim_approved", {
      leadId: order.lead_id,
      payload: { claimId: claim.id, orderId: order.id },
    });
    return NextResponse.json({ ok: true });
  }

  if (!note || String(note).trim().length < 10) {
    return NextResponse.json({ error: "denial requires a written reason (sent to the customer)" }, { status: 400 });
  }
  await updateClaim(claim.id, { status: "denied", resolution_note: String(note) });
  await emails.claimDenied(order.email, claim.id, String(note));
  return NextResponse.json({ ok: true });
}

/** Record a customer-reported outcome → savings counter. */
export async function PUT(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { orderId, monthlySavings, verified } = await req.json().catch(() => ({}));
  const monthly = Number(monthlySavings);
  if (!Number.isFinite(monthly) || monthly <= 0) {
    return NextResponse.json({ error: "monthlySavings must be a positive number" }, { status: 400 });
  }
  await addSavings({
    order_id: typeof orderId === "string" && orderId ? orderId : null,
    monthly_savings: monthly,
    annual_savings: monthly * 12,
    verified: verified !== false,
  });
  return NextResponse.json({ ok: true });
}
