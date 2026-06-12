import Stripe from "stripe";
import { env, useMock } from "@/lib/env";
import type { AttributionData } from "@/lib/tracking/attribution";

/** Compact attribution for Stripe metadata (500-char value limit). */
function attrMeta(attribution: AttributionData | null | undefined): Record<string, string> {
  if (!attribution) return {};
  const compact = JSON.stringify(attribution);
  return { attr: compact.length > 480 ? JSON.stringify({ first: attribution.first }) .slice(0, 480) : compact };
}

/**
 * Stripe wrapper. In mock mode no Stripe calls happen — the checkout page
 * shows a test-pay button and orders are created directly; upsells and the
 * Radar subscription "charge" instantly with fake IDs.
 */

let client: Stripe | null = null;

export function stripe(): Stripe {
  if (!client) {
    const key = env.stripeSecretKey();
    if (!key) throw new Error("STRIPE_SECRET_KEY missing — run in MOCK_MODE");
    client = new Stripe(key);
  }
  return client;
}

export const stripeIsMock = () => useMock.stripe();

/** Create the core-offer PaymentIntent (kit + optional bump). Real mode only. */
export async function createKitPaymentIntent(params: {
  amount: number; // cents
  email: string;
  checkId: string | null;
  bump: boolean;
  attribution?: AttributionData | null;
}): Promise<{ clientSecret: string; paymentIntentId: string }> {
  const customer = await findOrCreateCustomer(params.email);
  const pi = await stripe().paymentIntents.create({
    amount: params.amount,
    currency: "usd",
    customer: customer.id,
    receipt_email: params.email,
    // Save the card so post-purchase upsells are genuinely one-click.
    setup_future_usage: "off_session",
    automatic_payment_methods: { enabled: true },
    metadata: {
      product: "kit",
      check_id: params.checkId ?? "",
      bump: params.bump ? "1" : "0",
      email: params.email,
      ...attrMeta(params.attribution),
    },
  });
  return { clientSecret: pi.client_secret!, paymentIntentId: pi.id };
}

export async function createDiyPaymentIntent(params: {
  amount: number;
  email: string;
  checkId: string | null;
  attribution?: AttributionData | null;
}): Promise<{ clientSecret: string; paymentIntentId: string }> {
  const customer = await findOrCreateCustomer(params.email);
  const pi = await stripe().paymentIntents.create({
    amount: params.amount,
    currency: "usd",
    customer: customer.id,
    receipt_email: params.email,
    automatic_payment_methods: { enabled: true },
    metadata: {
      product: "diy",
      check_id: params.checkId ?? "",
      email: params.email,
      ...attrMeta(params.attribution),
    },
  });
  return { clientSecret: pi.client_secret!, paymentIntentId: pi.id };
}

const RADAR_PRODUCT_NAME = "Renewal Radar (annual)";

async function findOrCreateRadarProduct(): Promise<Stripe.Product> {
  const products = await stripe().products.list({ active: true, limit: 100 });
  const existing = products.data.find((p) => p.name === RADAR_PRODUCT_NAME);
  if (existing) return existing;
  return stripe().products.create({
    name: RADAR_PRODUCT_NAME,
    description: "60 days before every renewal: fresh market analysis + pre-drafted negotiation letter",
  });
}

async function findOrCreateCustomer(email: string): Promise<Stripe.Customer> {
  const existing = await stripe().customers.list({ email, limit: 1 });
  if (existing.data[0]) return existing.data[0];
  return stripe().customers.create({ email });
}

/** One-click charge on the saved payment method (upsell 1). */
export async function chargeSavedPaymentMethod(params: {
  originalPaymentIntentId: string;
  amount: number;
  description: string;
}): Promise<{ ok: boolean; paymentIntentId?: string; error?: string }> {
  try {
    const original = await stripe().paymentIntents.retrieve(params.originalPaymentIntentId);
    const customerId = typeof original.customer === "string" ? original.customer : original.customer?.id;
    const pmId =
      typeof original.payment_method === "string"
        ? original.payment_method
        : original.payment_method?.id;
    if (!customerId || !pmId) return { ok: false, error: "No saved payment method" };
    const pi = await stripe().paymentIntents.create({
      amount: params.amount,
      currency: "usd",
      customer: customerId,
      payment_method: pmId,
      off_session: true,
      confirm: true,
      description: params.description,
    });
    return { ok: pi.status === "succeeded", paymentIntentId: pi.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "charge failed" };
  }
}

/** Renewal Radar annual subscription on the saved payment method. */
export async function createRadarSubscription(params: {
  originalPaymentIntentId: string;
  priceCents: number;
}): Promise<{ ok: boolean; subscriptionId?: string; error?: string }> {
  try {
    const original = await stripe().paymentIntents.retrieve(params.originalPaymentIntentId);
    const customerId = typeof original.customer === "string" ? original.customer : original.customer?.id;
    const pmId =
      typeof original.payment_method === "string"
        ? original.payment_method
        : original.payment_method?.id;
    if (!customerId || !pmId) return { ok: false, error: "No saved payment method" };

    const product = await findOrCreateRadarProduct();
    const sub = await stripe().subscriptions.create({
      customer: customerId,
      default_payment_method: pmId,
      items: [
        {
          price_data: {
            currency: "usd",
            unit_amount: params.priceCents,
            recurring: { interval: "year" },
            product: product.id,
          },
        },
      ],
    });
    return { ok: true, subscriptionId: sub.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "subscription failed" };
  }
}

export async function refundPayment(paymentIntentId: string): Promise<{ ok: boolean; error?: string }> {
  try {
    await stripe().refunds.create({ payment_intent: paymentIntentId });
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "refund failed" };
  }
}
