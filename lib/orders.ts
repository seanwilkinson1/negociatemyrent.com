import {
  createKitRequest,
  createOrder,
  getLead,
  getOrderByPaymentIntent,
  logEvent,
} from "@/lib/db";
import { emails } from "@/lib/email/templates";
import { env } from "@/lib/env";
import { getMarketDataProvider, getTrendsCached } from "@/lib/market";
import { signedUrl } from "@/lib/signed-links";
import { sendServerEvent } from "@/lib/tracking/server";
import type { AttributionData } from "@/lib/tracking/attribution";
import { PRICES, type Order } from "@/lib/types";

/**
 * Order fulfillment — shared by the mock checkout, the Stripe webhook, and
 * the post-redirect resolver, all idempotent on the payment intent id.
 */

export async function fulfillKitOrder(params: {
  paymentIntentId: string;
  email: string;
  leadId: string | null;
  bump: boolean;
  sessionId?: string | null;
  attribution?: AttributionData | null;
}): Promise<Order> {
  const existing = await getOrderByPaymentIntent(params.paymentIntentId);
  if (existing) return existing;

  const lead = params.leadId ? await getLead(params.leadId) : null;
  const attribution =
    params.attribution ?? (lead?.attribution as AttributionData | null) ?? null;
  const order = await createOrder({
    lead_id: lead?.id ?? null,
    email: params.email.toLowerCase(),
    stripe_payment_intent: params.paymentIntentId,
    product: "kit",
    bump_purchased: params.bump,
    upsell1: false,
    radar_sub_id: null,
    amount_total: PRICES.kit + (params.bump ? PRICES.bump : 0),
    status: "paid",
    rent_regulated: lead?.route === "rent_regulated",
    attribution: (attribution as Record<string, unknown> | null) ?? null,
  });

  // server-side Purchase conversion — fired only on creation (idempotent)
  void sendServerEvent({
    name: "purchase_kit",
    eventId: `purchase:${order.id}`,
    email: order.email,
    valueCents: order.amount_total,
    attribution,
  });

  await logEvent("purchase_kit", {
    sessionId: params.sessionId,
    leadId: lead?.id ?? null,
    payload: { orderId: order.id, bump: params.bump, amount: order.amount_total },
  });
  if (params.bump) {
    await logEvent("bump_added", {
      sessionId: params.sessionId,
      leadId: lead?.id ?? null,
      payload: { orderId: order.id },
    });
  }

  await emails.orderConfirmation(order.email, order.id, {
    bump: params.bump,
    welcomeUrl: signedUrl(`/welcome?order=${order.id}`, order.id, "order"),
  });

  return order;
}

/** $49 credit applies when upgrading from a paid DIY order within 7 days. */
export function diyUpgradeCreditCents(diyOrder: Order | null): number {
  if (
    diyOrder &&
    diyOrder.product === "diy" &&
    diyOrder.status === "paid" &&
    Date.now() - new Date(diyOrder.created_at).getTime() < 7 * 24 * 3600 * 1000
  ) {
    return PRICES.diy;
  }
  return 0;
}

export async function fulfillDiyOrder(params: {
  paymentIntentId: string;
  email: string;
  leadId: string | null;
  sessionId?: string | null;
  attribution?: AttributionData | null;
}): Promise<Order> {
  const existing = await getOrderByPaymentIntent(params.paymentIntentId);
  if (existing) return existing;

  const lead = params.leadId ? await getLead(params.leadId) : null;
  const attribution =
    params.attribution ?? (lead?.attribution as AttributionData | null) ?? null;
  const order = await createOrder({
    lead_id: lead?.id ?? null,
    email: params.email.toLowerCase(),
    stripe_payment_intent: params.paymentIntentId,
    product: "diy",
    bump_purchased: false,
    upsell1: false,
    radar_sub_id: null,
    amount_total: PRICES.diy,
    status: "paid",
    rent_regulated: lead?.route === "rent_regulated",
    attribution: (attribution as Record<string, unknown> | null) ?? null,
  });

  void sendServerEvent({
    name: "purchase_diy",
    eventId: `purchase:${order.id}`,
    email: order.email,
    valueCents: order.amount_total,
    attribution,
  });

  await logEvent("purchase_diy", {
    sessionId: params.sessionId,
    leadId: lead?.id ?? null,
    payload: { orderId: order.id },
  });

  // DIY is instant: auto-generate the comp report (no human review, no
  // custom letter, no guarantee) and deliver immediately.
  const kit = await buildDiyKit(order, lead?.zip ?? null);

  await emails.diyDelivery(order.email, order.id, {
    kitUrl: signedUrl(`/letter/${kit.id}`, kit.id, "kit"),
    upgradeUrl: `${env.baseUrl()}/checkout?upgradeFrom=${order.id}`,
  });

  return order;
}

const DIY_TEMPLATE = `Dear [Landlord/Property Manager name],

Thank you for sending over my lease renewal for [unit/address]. I've enjoyed living here for [X years/months], and I'd like to stay.

I was surprised to see the proposed increase to $[proposed rent]. The comp report attached to my research shows similar units nearby listing for less — several with move-in specials. Given that, the proposed number is above what the market is asking right now.

As a tenant, I pay on time, take care of the unit, and don't generate turnover costs — no vacancy, no cleaning and repainting, no listing fees, no leasing commission. Keeping a reliable tenant is worth real money, and I'd like to land on a number that reflects that.

I'd be glad to renew at $[your counter]. If we can agree on that, I'm ready to sign right away.

Could you let me know by [date, ~1 week out]? I'd prefer to stay rather than start a move, but I need the numbers to make sense.

Best regards,
[Your name]
[Unit number]`;

async function buildDiyKit(order: Order, zip: string | null) {
  const provider = getMarketDataProvider();
  let research = {};
  if (zip) {
    try {
      const trends = await getTrendsCached(zip);
      const comps = await provider.getComps({
        address: zip, // ZIP-level lookup; fine for fixtures, best-effort live
        zip,
        bedrooms: 2,
        bathrooms: 1,
        propertyType: "apartment",
        limit: 8,
      });
      research = { trends, comps };
    } catch (e) {
      console.error("[diy] comp report generation failed, delivering template only", e);
    }
  }
  return createKitRequest({
    order_id: order.id,
    intake: null,
    research,
    letter_text: DIY_TEMPLATE,
    letter_versions: [{ text: DIY_TEMPLATE, at: new Date().toISOString(), source: "ai" }],
    status: "delivered",
    sla_deadline: null,
    delivered_at: new Date().toISOString(),
    rent_regulated: order.rent_regulated,
    validator_flags: [],
  });
}
