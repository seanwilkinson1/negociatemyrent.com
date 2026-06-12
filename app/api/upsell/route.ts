import { NextRequest, NextResponse } from "next/server";
import { getOrder, logEvent, updateOrder } from "@/lib/db";
import { verifySignedId } from "@/lib/signed-links";
import { chargeSavedPaymentMethod, stripeIsMock } from "@/lib/stripe";
import { PRICES } from "@/lib/types";
import { sendServerEvent } from "@/lib/tracking/server";
import type { AttributionData } from "@/lib/tracking/attribution";

/** One-click Upsell 1: We Handle the Back-and-Forth ($149). */
export async function POST(req: NextRequest) {
  const { orderId, token, sessionId } = await req.json().catch(() => ({}));
  if (typeof orderId !== "string" || !verifySignedId(orderId, "order", token)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const order = await getOrder(orderId);
  if (!order || order.status !== "paid") {
    return NextResponse.json({ error: "order not found" }, { status: 404 });
  }
  if (order.upsell1) return NextResponse.json({ ok: true, already: true });

  if (!stripeIsMock()) {
    const result = await chargeSavedPaymentMethod({
      originalPaymentIntentId: order.stripe_payment_intent!,
      amount: PRICES.upsell1,
      description: "NegotiateMyRent — We Handle the Back-and-Forth",
    });
    if (!result.ok) {
      return NextResponse.json({ error: result.error ?? "charge failed" }, { status: 402 });
    }
  }

  await updateOrder(order.id, {
    upsell1: true,
    amount_total: order.amount_total + PRICES.upsell1,
  });
  void sendServerEvent({
    name: "upsell1_purchase",
    eventId: `upsell1:${order.id}`,
    email: order.email,
    valueCents: PRICES.upsell1,
    attribution: (order.attribution as AttributionData | null) ?? null,
  });
  await logEvent("upsell1_purchase", {
    sessionId: typeof sessionId === "string" ? sessionId : null,
    leadId: order.lead_id,
    payload: { orderId: order.id },
  });

  return NextResponse.json({ ok: true });
}
