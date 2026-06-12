import { NextRequest, NextResponse } from "next/server";
import { fulfillDiyOrder, fulfillKitOrder } from "@/lib/orders";
import { getKitRequestByOrder } from "@/lib/db";
import { signId } from "@/lib/signed-links";
import { stripe, stripeIsMock } from "@/lib/stripe";
import { parseAttrCookie } from "@/lib/tracking/attribution";

/**
 * Post-redirect resolver for real-mode payments: the Payment Element
 * redirects back with ?payment_intent=pi_…; we verify with Stripe and
 * fulfill idempotently (webhook may not have landed yet).
 */
export async function POST(req: NextRequest) {
  if (stripeIsMock()) return NextResponse.json({ error: "mock mode" }, { status: 400 });

  const { paymentIntentId } = await req.json().catch(() => ({}));
  if (typeof paymentIntentId !== "string" || !paymentIntentId.startsWith("pi_")) {
    return NextResponse.json({ error: "bad payment intent" }, { status: 400 });
  }

  const pi = await stripe().paymentIntents.retrieve(paymentIntentId);
  if (pi.status !== "succeeded") {
    return NextResponse.json({ error: `payment ${pi.status}` }, { status: 402 });
  }

  const meta = pi.metadata ?? {};
  const email = meta.email || pi.receipt_email;
  if (!email) return NextResponse.json({ error: "no email on payment" }, { status: 400 });

  if (meta.product === "diy") {
    const order = await fulfillDiyOrder({
      paymentIntentId: pi.id,
      email,
      leadId: meta.check_id || null,
      attribution: parseAttrCookie(meta.attr),
    });
    const kit = await getKitRequestByOrder(order.id);
    return NextResponse.json({
      orderId: order.id,
      next: kit ? `/letter/${kit.id}?t=${signId(kit.id, "kit")}` : "/",
    });
  }

  const order = await fulfillKitOrder({
    paymentIntentId: pi.id,
    email,
    leadId: meta.check_id || null,
    bump: meta.bump === "1",
    attribution: parseAttrCookie(meta.attr),
  });
  return NextResponse.json({
    orderId: order.id,
    next: `/upgrade?order=${order.id}&t=${signId(order.id, "order")}`,
  });
}
