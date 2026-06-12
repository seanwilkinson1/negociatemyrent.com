import { anthropicIsMock, completeJson } from "@/lib/anthropic";
import type {
  IntakeData,
  LeverageSynthesis,
  ResearchData,
} from "@/lib/types";

/**
 * Stage C — leverage synthesis. One Claude call: intake + RentCast output +
 * concessions[] → structured negotiation strategy JSON.
 */

const SYSTEM = `You are the senior pricing analyst for a renter-advocacy service. You analyze lease-renewal situations and produce negotiation strategy as JSON.

Rules:
- Use ONLY the data provided. Never invent comps, concessions, or market figures.
- Every argument must cite a specific data point from the input.
- The strategy is pure market/business negotiation. NO legal arguments, NO statutes, NO rent-control or tenant-rights reasoning — even for regulated markets (those get a riskFlag instead).
- counterOffer must be a realistic monthly rent in dollars between the current rent and the proposed rent, justified by the market data. Aggressive but credible.
- Vacancy math: estimate the landlord's turnover cost if this tenant leaves (lost rent during vacancy, make-ready/repaint/clean, listing and leasing costs). State assumptions plainly.
- riskFlags: note anything the letter writer should adapt to (small landlord → softer tone, rent-regulated ZIP, occasionally-late payment history, very tight deadline, etc.)

Respond with ONLY a JSON object in exactly this shape:
{
  "leverageScore": <0-100>,
  "marketPosition": "<one sentence: proposed rent vs estimated market>",
  "topArguments": [{ "argument": "<the negotiation point>", "dataPoint": "<the specific data backing it>" }],
  "vacancyMath": { "estimatedTurnoverCost": <dollars>, "assumptions": "<plain-English assumptions>" },
  "suggestedAsk": { "counterOffer": <dollars/mo>, "fallbackPositions": [<dollars/mo>...], "nonRentAsks": ["<non-rent concession>"...] },
  "riskFlags": ["<flag>"...]
}`;

export async function synthesizeLeverage(
  intake: IntakeData,
  research: ResearchData,
  rentRegulated: boolean
): Promise<LeverageSynthesis> {
  if (anthropicIsMock()) return mockSynthesis(intake, research, rentRegulated);

  const user = JSON.stringify(
    {
      intake: {
        property: `${intake.street_address}${intake.unit ? " #" + intake.unit : ""}, ${intake.city}, ${intake.state} ${intake.zip}`,
        propertyName: intake.property_name || null,
        bedrooms: intake.bedrooms,
        bathrooms: intake.bathrooms,
        landlordType: intake.landlord_type,
        currentRent: intake.current_rent,
        proposedRent: intake.proposed_rent,
        feeChanges: intake.fee_changes || null,
        leaseStart: intake.lease_start,
        renewalDeadline: intake.renewal_deadline,
        paymentHistory: intake.payment_history,
        tenantStrengths: intake.tenant_strengths || null,
      },
      market: {
        rentEstimate: research.rentEstimate ?? null,
        comps: research.comps ?? [],
        trends: research.trends ?? null,
        concessions: research.concessions ?? [],
      },
      rentRegulatedZip: rentRegulated,
    },
    null,
    2
  );

  const result = await completeJson<LeverageSynthesis>({
    system: SYSTEM,
    user: `Analyze this renewal situation and produce the strategy JSON:\n\n${user}`,
    maxTokens: 2000,
  });

  // Sanity-clamp the model's numbers
  result.leverageScore = Math.max(0, Math.min(100, Math.round(result.leverageScore)));
  const co = result.suggestedAsk?.counterOffer;
  if (!co || co < intake.current_rent * 0.9 || co > intake.proposed_rent) {
    result.suggestedAsk = {
      ...result.suggestedAsk,
      counterOffer: defaultCounterOffer(intake),
    };
  }
  return result;
}

function defaultCounterOffer(intake: IntakeData): number {
  // Default ask: concede 25% of the proposed increase.
  const increase = intake.proposed_rent - intake.current_rent;
  return Math.round((intake.current_rent + increase * 0.25) / 5) * 5;
}

// ─── Mock synthesis (deterministic, data-derived — no fabrication) ──────────

function mockSynthesis(
  intake: IntakeData,
  research: ResearchData,
  rentRegulated: boolean
): LeverageSynthesis {
  const increase = intake.proposed_rent - intake.current_rent;
  const increasePct = (increase / intake.current_rent) * 100;
  const est = research.rentEstimate?.rent ?? intake.current_rent;
  const overMarketPct = ((intake.proposed_rent - est) / est) * 100;
  const comps = research.comps ?? [];
  const concessions = research.concessions ?? [];
  const trends = research.trends;

  const tenureMonths = Math.max(
    0,
    Math.round((Date.now() - new Date(intake.lease_start).getTime()) / (30.44 * 24 * 3600 * 1000))
  );

  const turnover = Math.round((intake.current_rent * 1.5 + 800) / 100) * 100;

  const topArguments: { argument: string; dataPoint: string }[] = [];
  if (overMarketPct > 0) {
    topArguments.push({
      argument: `The proposed rent is above what the market is asking for comparable units`,
      dataPoint: `Estimated market rent is $${est}/mo (range $${research.rentEstimate?.rentRangeLow}–$${research.rentEstimate?.rentRangeHigh}); the proposed $${intake.proposed_rent} is ${overMarketPct.toFixed(1)}% above it`,
    });
  }
  if (comps.length > 0) {
    const cheaper = comps.filter((c) => c.rent < intake.proposed_rent);
    const avg = Math.round(comps.reduce((s, c) => s + c.rent, 0) / comps.length);
    topArguments.push({
      argument: `${cheaper.length} of ${comps.length} nearby comparable units are listed below the proposed rent`,
      dataPoint: `Average asking rent across ${comps.length} comps within ${Math.max(...comps.map((c) => c.distanceMiles))} miles is $${avg}/mo`,
    });
  }
  if (trends && increasePct > Math.max(trends.yoyChangePct, 0) + 1) {
    topArguments.push({
      argument: `The proposed increase far outpaces the local market trend`,
      dataPoint: `Proposed increase is ${increasePct.toFixed(1)}% while ZIP ${trends.zip} rents are ${trends.direction === "falling" ? "down" : "up"} ${Math.abs(trends.yoyChangePct)}% year-over-year`,
    });
  }
  if (concessions.length > 0) {
    topArguments.push({
      argument: `Nearby properties are actively offering move-in concessions to fill units`,
      dataPoint: `${concessions.length} active offers documented, e.g. ${concessions[0].propertyName}: "${concessions[0].offerText}"`,
    });
  }
  topArguments.push({
    argument: `Replacing a reliable tenant costs far more than the rent difference at stake`,
    dataPoint: `Estimated turnover cost ≈ $${turnover} vs. $${Math.round(increase * 12)}/yr at stake in this negotiation`,
  });

  const counterOffer = Math.round((intake.current_rent + increase * 0.25) / 5) * 5;
  const fallback1 = Math.round((intake.current_rent + increase * 0.45) / 5) * 5;
  const fallback2 = Math.round((intake.current_rent + increase * 0.6) / 5) * 5;

  const riskFlags: string[] = [];
  if (intake.landlord_type === "small_landlord" || intake.landlord_type === "individual_owner") {
    riskFlags.push("small landlord — soften tone, lead with relationship");
  }
  if (rentRegulated) riskFlags.push("rent_regulated zip — market arguments only, no legal framing");
  if (intake.payment_history === "occasionally_late") {
    riskFlags.push("occasionally late payments — avoid leaning on payment record");
  }
  const daysToDeadline = Math.round(
    (new Date(intake.renewal_deadline).getTime() - Date.now()) / (24 * 3600 * 1000)
  );
  if (daysToDeadline > 0 && daysToDeadline < 10) {
    riskFlags.push(`tight deadline (${daysToDeadline} days) — request written response within 5 business days`);
  }

  return {
    leverageScore: Math.max(
      10,
      Math.min(95, Math.round(40 + overMarketPct * 2 + comps.length * 2 + (tenureMonths >= 24 ? 8 : 0)))
    ),
    marketPosition: `The proposed rent of $${intake.proposed_rent}/mo is ${
      overMarketPct >= 0 ? `${overMarketPct.toFixed(1)}% above` : `${Math.abs(overMarketPct).toFixed(1)}% below`
    } the estimated market rent of $${est}/mo for this unit type.`,
    topArguments: topArguments.slice(0, 4),
    vacancyMath: {
      estimatedTurnoverCost: turnover,
      assumptions: `~1 month vacancy at $${intake.current_rent} lost rent, ~$800 make-ready (clean, paint, touch-ups), plus listing/leasing effort of roughly half a month's rent.`,
    },
    suggestedAsk: {
      counterOffer,
      fallbackPositions: [fallback1, fallback2],
      nonRentAsks: ["waived or frozen parking fee", "one month free on a 13-month term", "no fee increases for the lease term"],
    },
    riskFlags,
  };
}
