import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { env } from "@/lib/env";
import { fulfillDiyOrder, fulfillKitOrder } from "@/lib/orders";
import { stripe, stripeIsMock } from "@/lib/stripe";
import { parseAttrCookie } from "@/lib/tracking/attribution";

/**
 * Stripe webhook — source of truth for order creation in real mode.
 * (The post-redirect resolver also fulfills idempotently in case the
 * webhook is delayed; both paths converge on the same payment intent id.)
 */
export async function POST(req: NextRequest) {
  if (stripeIsMock()) {
    return NextResponse.json({ ok: true, mock: true });
  }

  const secret = env.stripeWebhookSecret();
  if (!secret) return NextResponse.json({ error: "webhook secret missing" }, { status: 500 });

  const sig = req.headers.get("stripe-signature");
  const raw = await req.text();

  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(raw, sig ?? "", secret);
  } catch {
    return NextResponse.json({ error: "invalid signature" }, { status: 400 });
  }

  if (event.type === "payment_intent.succeeded") {
    const pi = event.data.object;
    const meta = pi.metadata ?? {};
    const email = meta.email || pi.receipt_email;
    if (!email) return NextResponse.json({ ok: true, skipped: "no email" });

    if (meta.product === "kit") {
      await fulfillKitOrder({
        paymentIntentId: pi.id,
        email,
        leadId: meta.check_id || null,
        bump: meta.bump === "1",
        attribution: parseAttrCookie(meta.attr),
      });
    } else if (meta.product === "diy") {
      await fulfillDiyOrder({
        paymentIntentId: pi.id,
        email,
        leadId: meta.check_id || null,
        attribution: parseAttrCookie(meta.attr),
      });
    }
    // Upsell-1 charges (product=upsell1) are recorded directly by /api/upsell.
  }

  return NextResponse.json({ received: true });
}
