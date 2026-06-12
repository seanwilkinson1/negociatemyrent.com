import { anthropicIsMock, complete } from "@/lib/anthropic";
import type { IntakeData, LeverageSynthesis, ResearchData, TonePreference } from "@/lib/types";
import { stricterInstruction, validateLetter } from "./validator";

/**
 * Stage D — letter generation. Fixed skeleton:
 * greeting → appreciation/tenure → market evidence (comps) → concession
 * evidence → vacancy math framing → specific counter-offer → warm close
 * with deadline.
 */

const SYSTEM = `You write lease-renewal negotiation letters on behalf of renters. The renter will send the letter themselves.

ABSOLUTE RULES — violating any of these makes the letter unusable:
1. First-person voice of the renter. Never mention NegotiateMyRent or any service, tool, or third party that helped.
2. NO legal content of any kind: no statutes, ordinances, or laws; no words like "legal", "illegal", "rights", "lawyer", "attorney", "sue"; no rent-control or rent-stabilization references; no fair-housing or discrimination references; no threats of any action beyond simply not renewing. This is pure market/business negotiation.
3. Use ONLY facts present in the provided data. Never invent comps, concessions, prices, or market figures. If a data section is empty, omit that part of the letter entirely.
4. Numbers do the persuading. Cite specific comps (address or property name + rent), specific concessions, and the turnover-cost estimate.

STRUCTURE (fixed skeleton — omit any section whose data is missing):
1. Greeting (to the manager by name if known, otherwise "Hi [property] team,")
2. Appreciation + tenure (how long they've lived there, that they'd like to stay)
3. Market evidence — the proposed rent vs. the market estimate and named comps with rents
4. Concession evidence — active offers at nearby properties (only if provided)
5. Vacancy-math framing — what a turnover would cost, politely
6. The specific counter-offer — the exact monthly number, plus willingness to sign promptly; optionally one non-rent ask
7. Warm close with a response deadline (5–7 business days)

TONE: match the requested tone (professional / firm / friendly). For small landlords or individual owners, warmer and more personal. Length: 250–400 words. Output ONLY the letter text — no subject line, no commentary, no markdown.`;

export async function generateLetter(params: {
  intake: IntakeData;
  research: ResearchData;
  synthesis: LeverageSynthesis;
}): Promise<{ letter: string; flags: string[] }> {
  const { intake, research, synthesis } = params;

  if (anthropicIsMock()) {
    const letter = mockLetter(intake, research, synthesis);
    const v = validateLetter(letter);
    return { letter, flags: v.flags };
  }

  const user = buildUserPrompt(intake, research, synthesis);

  let letter = (await complete({ system: SYSTEM, user, maxTokens: 1500 })).trim();
  let v = validateLetter(letter);
  if (!v.ok) {
    // One stricter regeneration, then flag for admin if still failing.
    letter = (
      await complete({ system: SYSTEM, user: user + stricterInstruction(v.flags), maxTokens: 1500 })
    ).trim();
    v = validateLetter(letter);
  }
  return { letter, flags: v.flags };
}

function buildUserPrompt(
  intake: IntakeData,
  research: ResearchData,
  synthesis: LeverageSynthesis
): string {
  const tenureMonths = Math.max(
    1,
    Math.round((Date.now() - new Date(intake.lease_start).getTime()) / (30.44 * 24 * 3600 * 1000))
  );
  return `Write the renewal negotiation letter.

RENTER & PROPERTY:
${JSON.stringify(
    {
      renterName: intake.full_name,
      property: `${intake.street_address}${intake.unit ? " #" + intake.unit : ""}, ${intake.city}, ${intake.state}`,
      propertyName: intake.property_name || null,
      managerName: intake.manager_name || null,
      landlordType: intake.landlord_type,
      tenureMonths,
      currentRent: intake.current_rent,
      proposedRent: intake.proposed_rent,
      feeChanges: intake.fee_changes || null,
      renewalDeadline: intake.renewal_deadline,
      paymentHistory: intake.payment_history,
      tenantStrengths: intake.tenant_strengths || null,
      requestedTone: intake.tone,
    },
    null,
    2
  )}

MARKET DATA (use only this; omit sections with no data):
${JSON.stringify(
    {
      rentEstimate: research.rentEstimate ?? null,
      comps: (research.comps ?? []).slice(0, 6),
      trends: research.trends ?? null,
      concessions: research.concessions ?? [],
    },
    null,
    2
  )}

STRATEGY:
${JSON.stringify(
    {
      marketPosition: synthesis.marketPosition,
      topArguments: synthesis.topArguments,
      vacancyMath: synthesis.vacancyMath,
      counterOffer: synthesis.suggestedAsk.counterOffer,
      nonRentAsks: synthesis.suggestedAsk.nonRentAsks,
      riskFlags: synthesis.riskFlags,
    },
    null,
    2
  )}`;
}

// ─── Mock letter (deterministic, template-filled from real research data) ───

function mockLetter(
  intake: IntakeData,
  research: ResearchData,
  synthesis: LeverageSynthesis
): string {
  const tenureMonths = Math.max(
    1,
    Math.round((Date.now() - new Date(intake.lease_start).getTime()) / (30.44 * 24 * 3600 * 1000))
  );
  const tenure =
    tenureMonths >= 24
      ? `${Math.floor(tenureMonths / 12)} years`
      : tenureMonths >= 12
        ? "over a year"
        : `${tenureMonths} months`;

  const greeting = intake.manager_name
    ? `Dear ${intake.manager_name},`
    : intake.property_name
      ? `Hi ${intake.property_name} team,`
      : "Hello,";

  // Only cite comps that actually support the case (asking below the proposal).
  const allComps = research.comps ?? [];
  const supportive = allComps.filter((c) => c.rent < intake.proposed_rent);
  const comps = (supportive.length >= 2 ? supportive : allComps).slice(0, 3);
  const compLines = comps
    .map((c) => `  • ${c.address} — ${c.bedrooms}bd/${c.bathrooms}ba, $${c.rent}/mo (${c.distanceMiles} mi away)`)
    .join("\n");

  const concessions = research.concessions ?? [];
  const concessionPara =
    concessions.length > 0
      ? `\nSeveral nearby communities are also offering move-in incentives right now — for example, ${concessions
          .slice(0, 2)
          .map((c) => `${c.propertyName} (${c.offerText})`)
          .join(" and ")}. New residents are effectively paying meaningfully less than face-value rents.\n`
      : "";

  const est = research.rentEstimate;
  const trends = research.trends;
  const increasePct = ((intake.proposed_rent - intake.current_rent) / intake.current_rent) * 100;
  let marketLine: string;
  if (est && est.rent < intake.proposed_rent) {
    marketLine = `Based on current listings, the market rate for a ${intake.bedrooms}-bedroom like mine is around $${est.rent}/mo (most fall between $${est.rentRangeLow} and $${est.rentRangeHigh}), which makes the proposed $${intake.proposed_rent} hard to square with the market:`;
  } else if (trends && increasePct > Math.max(trends.yoyChangePct, 0) + 1) {
    marketLine = `Rents in ${intake.zip} are ${
      trends.yoyChangePct >= 0 ? `up only ${trends.yoyChangePct}%` : `down ${Math.abs(trends.yoyChangePct)}%`
    } year-over-year, while my proposed increase works out to ${increasePct.toFixed(1)}% — several times the market's pace. Comparable units nearby are asking:`;
  } else {
    marketLine = `I've been watching comparable units nearby, and there are similar homes asking less than the proposed number:`;
  }

  const friendly = intake.tone === "friendly";
  const firm = intake.tone === "firm";

  return `${greeting}

Thank you for sending over my renewal for ${intake.street_address}${intake.unit ? ` #${intake.unit}` : ""}. I've been here ${tenure}, I genuinely like living here, and my first choice is to stay${intake.tenant_strengths ? ` — I think I've been the kind of resident who makes that easy (${intake.tenant_strengths.toLowerCase().slice(0, 120)})` : ""}.

That said, the proposed increase from $${intake.current_rent} to $${intake.proposed_rent} gave me pause, so I did some homework. ${marketLine}

${compLines}
${concessionPara}
There's also the practical math on both sides: if I move, a turnover typically runs $${synthesis.vacancyMath.estimatedTurnoverCost.toLocaleString()} or more once vacancy, make-ready, and re-leasing are counted — far more than the difference we're discussing. Keeping a reliable, ${intake.payment_history === "never_late" ? "always-on-time" : "established"} resident at a fair number seems like the better outcome for everyone.

${firm ? "Here is what I can do:" : "With all that in mind, here's my proposal:"} I'd be glad to renew at $${synthesis.suggestedAsk.counterOffer}/mo${synthesis.suggestedAsk.nonRentAsks[0] ? ` (or the proposed rate with ${synthesis.suggestedAsk.nonRentAsks[0]})` : ""}. If we can land there, I'm ready to sign right away.

Could you let me know by ${respondBy(intake.renewal_deadline)}? ${friendly ? "I'd really love to make staying work." : "I'd prefer to resolve this well before my renewal deadline."}

${friendly ? "Warmly," : "Best regards,"}
${intake.full_name}
${intake.street_address}${intake.unit ? ` #${intake.unit}` : ""}`;
}

function respondBy(deadline: string): string {
  const d = new Date(deadline);
  const respond = new Date(Math.min(Date.now() + 7 * 24 * 3600 * 1000, d.getTime() - 5 * 24 * 3600 * 1000));
  const safe = respond.getTime() > Date.now() ? respond : new Date(Date.now() + 5 * 24 * 3600 * 1000);
  return safe.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
}

export type { TonePreference };
