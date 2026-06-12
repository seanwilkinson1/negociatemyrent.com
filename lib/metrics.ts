import { listClaims, listEvents, listKitRequests, listLeads, listOrders, totalVerifiedSavings } from "@/lib/db";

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
