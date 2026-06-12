import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { getOrder, logEvent, updateOrder } from "@/lib/db";
import { verifySignedId } from "@/lib/signed-links";
import { createRadarSubscription, stripeIsMock } from "@/lib/stripe";
import { PRICES } from "@/lib/types";
import { sendServerEvent } from "@/lib/tracking/server";
import type { AttributionData } from "@/lib/tracking/attribution";

/** One-click Upsell 2: Renewal Radar ($69/yr Stripe subscription). */
export async function POST(req: NextRequest) {
  const { orderId, token, sessionId } = await req.json().catch(() => ({}));
  if (typeof orderId !== "string" || !verifySignedId(orderId, "order", token)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const order = await getOrder(orderId);
  if (!order || order.status !== "paid") {
    return NextResponse.json({ error: "order not found" }, { status: 404 });
  }
  if (order.radar_sub_id) return NextResponse.json({ ok: true, already: true });

  let subId = `mock_sub_${randomUUID()}`;
  if (!stripeIsMock()) {
    const result = await createRadarSubscription({
      originalPaymentIntentId: order.stripe_payment_intent!,
      priceCents: PRICES.radar_annual,
    });
    if (!result.ok) {
      return NextResponse.json({ error: result.error ?? "subscription failed" }, { status: 402 });
    }
    subId = result.subscriptionId!;
  }

  await updateOrder(order.id, { radar_sub_id: subId });
  void sendServerEvent({
    name: "radar_purchase",
    eventId: `radar:${order.id}`,
    email: order.email,
    valueCents: PRICES.radar_annual,
    attribution: (order.attribution as AttributionData | null) ?? null,
  });
  await logEvent("radar_purchase", {
    sessionId: typeof sessionId === "string" ? sessionId : null,
    leadId: order.lead_id,
    payload: { orderId: order.id, subId },
  });

  return NextResponse.json({ ok: true });
}
