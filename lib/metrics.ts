import { listClaims, listEvents, listKitRequests, listLeads, listOrders, totalVerifiedSavings } from "@/lib/db";
import type { AttributionData } from "@/lib/tracking/attribution";

// ─── Channels attribution report ────────────────────────────────────────────

export interface ChannelRow {
  source: string;
  medium: string;
  campaign: string;
  leads: number;
  purchases: number;
  revenueCents: number;
  conversionPct: number;
}

function channelKey(attr: unknown): { source: string; medium: string; campaign: string } {
  const a = (attr ?? {}) as AttributionData;
  const first = a.first;
  // city pages count as their own source when no paid tag exists
  if (!first?.utm_source && a.source_city_page) {
    return { source: `city:${a.source_city_page}`, medium: "organic", campaign: "(none)" };
  }
  return {
    source: first?.utm_source ?? "(none)",
    medium: first?.utm_medium ?? "(none)",
    campaign: first?.utm_campaign ?? "(none)",
  };
}

export async function computeChannels(opts: { from?: string; to?: string } = {}): Promise<ChannelRow[]> {
  const [leads, orders] = await Promise.all([listLeads(), listOrders()]);
  const fromTs = opts.from ? new Date(opts.from).getTime() : 0;
  const toTs = opts.to ? new Date(opts.to).getTime() + 24 * 3600 * 1000 : Infinity;
  const inRange = (iso: string) => {
    const t = new Date(iso).getTime();
    return t >= fromTs && t < toTs;
  };

  const buckets = new Map<string, ChannelRow>();
  const bucketFor = (attr: unknown): ChannelRow => {
    const k = channelKey(attr);
    const id = `${k.source}|${k.medium}|${k.campaign}`;
    let row = buckets.get(id);
    if (!row) {
      row = { ...k, leads: 0, purchases: 0, revenueCents: 0, conversionPct: 0 };
      buckets.set(id, row);
    }
    return row;
  };

  for (const lead of leads) {
    if (!inRange(lead.created_at)) continue;
    bucketFor(lead.attribution).leads++;
  }
  for (const order of orders) {
    if (!inRange(order.created_at) || order.status === "failed") continue;
    const row = bucketFor(order.attribution);
    row.purchases++;
    if (order.status !== "refunded") row.revenueCents += order.amount_total;
  }

  const rows = [...buckets.values()];
  for (const row of rows) {
    row.conversionPct = row.leads > 0 ? Math.round((row.purchases / row.leads) * 1000) / 10 : 0;
  }
  return rows.sort((a, b) => b.revenueCents - a.revenueCents || b.leads - a.leads);
}

export interface FunnelMetrics {
  landingViews: number;
  checksStarted: number;
  checksCompleted: number;
  routedSmallIncrease: number;
  routedRentRegulated: number;
  resultsViews: number;
  checkoutViews: number;
  kitPurchases: number;
  diyPurchases: number;
  exitIntentShown: number;
  purchaseConversionPct: number; // kit purchases / checks completed
  bumpTakeRatePct: number;
  upsell1Views: number;
  upsell1TakeRatePct: number;
  radarViews: number;
  radarTakeRatePct: number;
  aovCents: number;
  refundRatePct: number;
  slaHitRatePct: number | null;
  intakesCompleted: number;
  kitsDelivered: number;
  claimsSubmitted: number;
  claimsApproved: number;
  totalClaimedSavings: number;
  leads: number;
}

export async function computeMetrics(): Promise<FunnelMetrics> {
  const [events, leads, orders, kits, claims, savings] = await Promise.all([
    listEvents(),
    listLeads(),
    listOrders(),
    listKitRequests(),
    listClaims(),
    totalVerifiedSavings(),
  ]);

  const count = (name: string) => events.filter((e) => e.name === name).length;

  const kitOrders = orders.filter((o) => o.product === "kit");
  const paidOrders = orders.filter((o) => o.status !== "failed");
  const refunded = orders.filter((o) => o.status === "refunded");

  const checksCompleted = count("check_completed");
  const kitPurchases = count("purchase_kit");
  const upsell1Views = count("upsell1_view");
  const radarViews = count("radar_view");

  const deliveredKits = kits.filter((k) => k.status === "delivered" && k.sla_deadline);
  const slaMet = deliveredKits.filter(
    (k) => k.delivered_at && k.sla_deadline && k.delivered_at <= k.sla_deadline
  );

  const pct = (num: number, den: number) => (den > 0 ? Math.round((num / den) * 1000) / 10 : 0);

  return {
    landingViews: count("landing_view"),
    checksStarted: count("check_started"),
    checksCompleted,
    routedSmallIncrease: count("route_small_increase"),
    routedRentRegulated: count("route_rent_regulated"),
    resultsViews: count("results_view"),
    checkoutViews: count("checkout_view"),
    kitPurchases,
    diyPurchases: count("purchase_diy"),
    exitIntentShown: count("exit_intent_shown"),
    purchaseConversionPct: pct(kitPurchases, checksCompleted),
    bumpTakeRatePct: pct(kitOrders.filter((o) => o.bump_purchased).length, kitOrders.length),
    upsell1Views,
    upsell1TakeRatePct: pct(count("upsell1_purchase"), upsell1Views),
    radarViews,
    radarTakeRatePct: pct(count("radar_purchase"), radarViews),
    aovCents:
      paidOrders.length > 0
        ? Math.round(paidOrders.reduce((s, o) => s + o.amount_total, 0) / paidOrders.length)
        : 0,
    refundRatePct: pct(refunded.length, orders.length),
    slaHitRatePct: deliveredKits.length > 0 ? pct(slaMet.length, deliveredKits.length) : null,
    intakesCompleted: count("intake_completed"),
    kitsDelivered: count("kit_delivered"),
    claimsSubmitted: count("claim_submitted"),
    claimsApproved: claims.filter((c) => c.status === "approved").length,
    totalClaimedSavings: savings,
    leads: leads.length,
  };
}
