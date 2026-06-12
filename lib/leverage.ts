import type { MarketTrends, PropertyType } from "@/lib/types";

/**
 * Leverage Score (0–100) for the free Reality Check.
 * Higher = more negotiating leverage for the renter.
 *
 * Inputs: how far the proposed increase outruns the ZIP trend, the absolute
 * dollar size of the increase, property type (multifamily = comp-rich), and
 * tenure if provided.
 */
export function computeLeverageScore(params: {
  currentRent: number;
  proposedRent: number;
  trends: MarketTrends;
  propertyType: PropertyType;
  tenureMonths?: number | null;
}): { score: number; drivers: string[] } {
  const { currentRent, proposedRent, trends, propertyType, tenureMonths } = params;
  const increaseAmount = proposedRent - currentRent;
  const increasePct = currentRent > 0 ? (increaseAmount / currentRent) * 100 : 0;

  let score = 30; // base: any renewal increase is an opening offer
  const drivers: string[] = [];

  // 1. Increase vs market trend (up to 35 pts)
  const gap = increasePct - Math.max(trends.yoyChangePct, 0);
  if (gap > 0) score += Math.min(35, Math.round(gap * 4));
  const trendLabel =
    trends.direction === "falling"
      ? `falling ${Math.abs(trends.yoyChangePct)}% YoY`
      : trends.direction === "flat"
        ? "roughly flat YoY"
        : `up only ${trends.yoyChangePct}% YoY`;
  if (gap > 1) {
    const multiple =
      trends.yoyChangePct > 0.4 ? ` — ${Math.round((increasePct / trends.yoyChangePct) * 10) / 10}x the market trend` : "";
    drivers.push(
      `Your proposed increase is ${increasePct.toFixed(1)}%${multiple}, while rents in ${trends.zip} are ${trendLabel}`
    );
  } else {
    drivers.push(`Rents in ${trends.zip} are ${trendLabel}`);
  }

  // 2. Absolute increase size (up to 15 pts) — bigger ask, more room to cut
  score += Math.min(15, Math.round(increaseAmount / 25));
  if (increaseAmount >= 150) {
    drivers.push(
      `A $${Math.round(increaseAmount)}/mo ask leaves real room to negotiate — landlords expect a counter`
    );
  }

  // 3. Property type (up to 10 pts) — multifamily has abundant public comps
  if (propertyType === "apartment") {
    score += 10;
    drivers.push("Multifamily building = plenty of comparable units to price against");
  } else if (propertyType === "condo" || propertyType === "townhome") {
    score += 6;
  } else {
    score += 3;
  }

  // 4. Tenure (up to 10 pts) — long tenants are expensive to replace
  if (tenureMonths && tenureMonths >= 12) {
    score += Math.min(10, Math.floor(tenureMonths / 12) * 4);
    if (tenureMonths >= 24) {
      drivers.push(
        `${Math.floor(tenureMonths / 12)}+ years of tenancy — replacing you costs your landlord thousands in turnover`
      );
    }
  }

  // Falling market is extra leverage
  if (trends.direction === "falling") score += 8;

  return { score: Math.max(5, Math.min(100, Math.round(score))), drivers: drivers.slice(0, 3) };
}
