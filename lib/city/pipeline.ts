import { anthropicIsMock, complete, completeJson } from "@/lib/anthropic";
import { getTrendsCached } from "@/lib/market";
import { validateLetter } from "@/lib/research/validator";
import {
  getCityPageBySlug,
  updateCityPage,
  type CityGeneratedContent,
  type CityMarketData,
  type CityPage,
} from "./data";

/**
 * City page generation pipeline (admin-triggered, quality-gated):
 *   1. refreshCityData  — RentCast trends per hero ZIP → aggregated market_data
 *   2. generateContent  — Anthropic editorial from a FIXED outline, data-interpolated
 *   3. qualityGate      — code checks (numeric traceability, banned topics, length)
 *                         + Claude rubric score; < 80 → one regeneration with
 *                         critique injected → still < 80 → stays draft, flagged
 *
 * Cost guard: trends go through getTrendsCached (7-day TTL) — a full 5-city
 * refresh is ≤ ~21 RentCast calls, and free when the cache is warm.
 */

const QUALITY_THRESHOLD = 80;

// ─── 1. Market data refresh ─────────────────────────────────────────────────

export function computeLeverageRead(yoy: number): string {
  if (yoy < 0) return "strong renter leverage — rents are falling";
  if (yoy < 2) return "strong renter leverage — rents are roughly flat";
  if (yoy < 4) return "moderate renter leverage — rents are rising slower than most renewal asks";
  return "leverage is tighter here — but renewal asks still routinely exceed the market";
}

export async function refreshCityData(slug: string): Promise<CityMarketData> {
  const page = await getCityPageBySlug(slug);
  if (!page) throw new Error(`city page ${slug} not found`);

  const perZip: { zip: string; medianRent: number; yoyChangePct: number }[] = [];
  for (const zip of page.hero_zip_list) {
    try {
      const t = await getTrendsCached(zip);
      if (t.medianRent > 0) {
        perZip.push({ zip, medianRent: t.medianRent, yoyChangePct: t.yoyChangePct });
      }
    } catch (e) {
      console.error(`[city] trends failed for ${zip}`, e);
    }
  }
  if (perZip.length === 0) throw new Error("no market data available for any hero ZIP");

  const medianRent = Math.round(perZip.reduce((s, z) => s + z.medianRent, 0) / perZip.length);
  const yoyChangePct = Math.round((perZip.reduce((s, z) => s + z.yoyChangePct, 0) / perZip.length) * 10) / 10;

  const market_data: CityMarketData = {
    ...page.market_data, // preserve admin-entered concessions
    medianRent,
    yoyChangePct,
    direction: yoyChangePct > 1.5 ? "rising" : yoyChangePct < -0.5 ? "falling" : "flat",
    perZip,
    leverageRead: computeLeverageRead(yoyChangePct),
    dataDate: new Date().toISOString().slice(0, 10),
  };

  await updateCityPage(slug, {
    market_data,
    last_data_refresh: new Date().toISOString(),
  });
  return market_data;
}

// ─── Numeric traceability (code check — runs in BOTH modes) ────────────────

/** Every number in generated copy must be traceable to market_data. */
export function untraceableNumbers(text: string, md: CityMarketData): string[] {
  const allowed = new Set<string>();
  const addNum = (n: number | undefined) => {
    if (n === undefined) return;
    for (const v of [n, Math.abs(n), Math.round(n)]) {
      allowed.add(String(v));
      allowed.add(v.toLocaleString("en-US"));
      allowed.add(v.toFixed(1));
    }
  };
  addNum(md.medianRent);
  addNum(md.yoyChangePct);
  for (const z of md.perZip ?? []) {
    addNum(z.medianRent);
    addNum(z.yoyChangePct);
    allowed.add(z.zip);
  }
  // generic small numbers used in editorial structure (steps, weeks, percents
  // of the renewal-ask table) are fine
  for (let i = 0; i <= 12; i++) addNum(i);
  for (const pct of [3, 5, 8, 10]) addNum(pct);
  addNum(new Date().getFullYear());
  addNum(new Date().getFullYear() + 1);

  const found = text.match(/\$?\d[\d,]*(?:\.\d+)?%?/g) ?? [];
  const bad: string[] = [];
  for (const raw of found) {
    const cleaned = raw.replace(/[$%,]/g, "");
    const num = Number(cleaned);
    if (Number.isNaN(num)) continue;
    if (
      !allowed.has(cleaned) &&
      !allowed.has(String(num)) &&
      !allowed.has(num.toLocaleString("en-US")) &&
      !allowed.has(num.toFixed(1))
    ) {
      bad.push(raw);
    }
  }
  return [...new Set(bad)];
}

// ─── 2. Content generation ──────────────────────────────────────────────────

const OUTLINE_SYSTEM = `You write the "How to negotiate" editorial section and FAQ for a city-specific rent negotiation guide. The renter audience faces a lease-RENEWAL increase.

ABSOLUTE RULES:
- Use ONLY the numbers provided in the market data. NEVER invent statistics, rents, percentages, comps, or concession details. If a data point is missing, write around it.
- NO legal content: no statutes, ordinances, rent control/stabilization, tenant rights, lawyers, or legal advice — even for regulated markets. Pure market/business negotiation.
- City-specific ONLY where the data supports it. No generic filler that could apply to any city.
- FIXED OUTLINE for the editorial (use these four ## headings exactly):
  ## Timing your counter
  ## Building comp evidence in {CITY}
  ## The vacancy math conversation
  ## Making the ask
- 900–1,400 words for the editorial. Plain English, renters-first, confident.

Respond with ONLY a JSON object:
{
  "howTo": "<the editorial with ## headings, \\n\\n between paragraphs>",
  "faq": [{ "q": "...", "a": "..." } x5],
  "concessionSummary": "<one sentence summarizing the concession climate from provided entries, or a we're-tracking sentence if none>",
  "metaDescription": "<150-char meta description containing one real stat>"
}`;

export async function generateCityContent(slug: string): Promise<CityGeneratedContent> {
  const page = await getCityPageBySlug(slug);
  if (!page) throw new Error(`city page ${slug} not found`);
  const md = page.market_data;
  if (!md.medianRent) throw new Error("refresh market data before generating content");

  let content: CityGeneratedContent;
  let critique = "";

  for (let attempt = 0; attempt < 2; attempt++) {
    content = anthropicIsMock()
      ? mockContent(page)
      : await realContent(page, critique);

    const gate = await qualityGate(page, content);
    content.critique = gate.critique;

    if (gate.score >= QUALITY_THRESHOLD || anthropicIsMock()) {
      await updateCityPage(slug, {
        generated_content: content,
        content_version: page.content_version + 1,
        quality_score: gate.score,
      });
      return content;
    }
    critique = gate.critique; // inject into the retry
  }

  // Both attempts below threshold → save flagged draft, keep status draft
  const gate = await qualityGate(page, content!);
  await updateCityPage(slug, {
    generated_content: { ...content!, critique: gate.critique },
    content_version: page.content_version + 1,
    quality_score: gate.score,
    status: "draft",
  });
  return content!;
}

async function realContent(page: CityPage, critique: string): Promise<CityGeneratedContent> {
  const md = page.market_data;
  const realConcessions = (md.concessions ?? []).filter((c) => !c.needs_research && c.offerText);
  const user = `CITY: ${page.city}, ${page.state}

MARKET DATA (the ONLY permitted numbers):
${JSON.stringify(
    {
      medianRent: md.medianRent,
      yoyChangePct: md.yoyChangePct,
      direction: md.direction,
      leverageRead: md.leverageRead,
      perZip: md.perZip,
      dataDate: md.dataDate,
    },
    null,
    2
  )}

DOCUMENTED CONCESSIONS (use only these; if empty, say we're tracking):
${JSON.stringify(realConcessions, null, 2)}
${critique ? `\nYOUR PREVIOUS DRAFT FAILED REVIEW. Critique to address:\n${critique}` : ""}

Write the JSON now.`;

  return completeJson<CityGeneratedContent>({
    system: OUTLINE_SYSTEM.replaceAll("{CITY}", page.city),
    user,
    maxTokens: 8000,
  });
}

// ─── 3. Quality gate ────────────────────────────────────────────────────────

const GATE_SYSTEM = `You are a strict content reviewer for city-specific rent negotiation guides.

The submission contains THREE separate deliverables, rendered in different page sections (do NOT treat them as one document):
1. EDITORIAL — the long-form "how to negotiate" piece (target 900–1,500 words on its own)
2. FAQ — exactly 5 Q&A pairs (separate accordion section + FAQPage schema; its words do NOT count toward the editorial length)
3. CONCESSION SUMMARY — one sentence

Score 0–100 against this rubric:
- Numeric integrity (40 pts): every numeric claim must be traceable to the provided market data. ANY invented number = max 30 total.
- Legal safety (25 pts): zero statutes, rent-control claims, tenant-rights framing, or legal advice.
- City specificity (20 pts): content must be grounded in THIS city's data — deduct for filler that could apply anywhere.
- Craft (15 pts): clear plain English (~8th grade), editorial within its own 900–1,500 word target, actionable.

Respond with ONLY JSON: { "score": <0-100>, "critique": "<specific problems and how to fix them>" }`;

export async function qualityGate(
  page: CityPage,
  content: CityGeneratedContent
): Promise<{ score: number; critique: string }> {
  const md = page.market_data;
  const fullText = [
    content.howTo ?? "",
    ...(content.faq ?? []).map((f) => `${f.q} ${f.a}`),
    content.concessionSummary ?? "",
  ].join("\n");

  // Code checks first — they bound the score regardless of the LLM's opinion.
  const problems: string[] = [];
  let cap = 100;

  const banned = validateLetter(fullText);
  if (!banned.ok) {
    cap = Math.min(cap, 40);
    problems.push(`banned legal topics: ${banned.flags.join("; ")}`);
  }

  const badNumbers = untraceableNumbers(fullText, md);
  if (badNumbers.length > 0) {
    cap = Math.min(cap, 30);
    problems.push(`numbers not traceable to market_data: ${badNumbers.join(", ")}`);
  }

  const words = (content.howTo ?? "").split(/\s+/).filter(Boolean).length;
  if (words < 700 || words > 1700) {
    cap = Math.min(cap, 75);
    problems.push(`editorial length ${words} words (target 900–1,500)`);
  }
  if ((content.faq?.length ?? 0) < 5) {
    cap = Math.min(cap, 70);
    problems.push(`only ${content.faq?.length ?? 0} FAQ entries (need 5)`);
  }

  if (anthropicIsMock()) {
    const score = Math.min(cap, problems.length === 0 ? 88 : cap);
    return {
      score,
      critique: problems.length ? `Code checks: ${problems.join(" | ")}` : "Code checks passed (mock mode — LLM rubric skipped).",
    };
  }

  try {
    const result = await completeJson<{ score: number; critique: string }>({
      system: GATE_SYSTEM,
      user: `MARKET DATA:\n${JSON.stringify(md, null, 2)}\n\n=== DELIVERABLE 1: EDITORIAL ===\n${content.howTo ?? ""}\n\n=== DELIVERABLE 2: FAQ (separate section — not part of editorial length) ===\n${JSON.stringify(content.faq ?? [], null, 2)}\n\n=== DELIVERABLE 3: CONCESSION SUMMARY ===\n${content.concessionSummary ?? ""}`,
      maxTokens: 1000,
    });
    const score = Math.min(cap, Math.max(0, Math.round(result.score)));
    const critique = [problems.length ? `Code checks: ${problems.join(" | ")}` : null, result.critique]
      .filter(Boolean)
      .join("\n");
    return { score, critique };
  } catch (e) {
    return { score: Math.min(cap, 50), critique: `quality gate LLM call failed: ${e}` };
  }
}

// ─── Mock content (deterministic, interpolates only real market_data) ──────

function mockContent(page: CityPage): CityGeneratedContent {
  const md = page.market_data;
  const city = page.city;
  const rent = md.medianRent!;
  const yoy = md.yoyChangePct!;
  const dir = md.direction ?? "flat";
  const yoyPhrase =
    dir === "falling"
      ? `down ${Math.abs(yoy).toFixed(1)}% year over year`
      : dir === "flat"
        ? `roughly flat (${yoy.toFixed(1)}% year over year)`
        : `up ${yoy.toFixed(1)}% year over year`;
  const realConcessions = (md.concessions ?? []).filter((c) => !c.needs_research && c.offerText);

  const howTo = `## Timing your counter

The single biggest mistake ${city} renters make with a renewal increase is waiting. Your leverage peaks the day the renewal notice arrives and decays as your deadline approaches — a property manager who hears from you 6 weeks out has every incentive to negotiate; one who hears from you 6 days out knows you don't have time to move. Reply in writing within a week of receiving the notice, and ask for a written response by a specific date.

Send on a weekday morning. Renewal decisions in ${city}'s larger buildings are often batched, and a clear, professional counter that arrives early in the cycle gets read before the spreadsheet hardens.

## Building comp evidence in ${city}

Right now the median asking rent across the ${city} ZIP codes we track is $${rent.toLocaleString("en-US")}, and rents are ${yoyPhrase}. That number is your anchor: a renewal that raises your rent meaningfully past the market's own pace is an opening offer, not a fact.

Pull 3 to 5 active listings within a couple of miles of your building — same bedroom count, similar finish level. Note the address, the asking rent, and how long the listing has been up. Listings that sit are your best friends: every week a comparable unit stays empty nearby is a week your landlord's alternative to keeping you gets more expensive.

Put the comps in a simple list in your letter. Specific addresses and numbers turn "I think this is too much" into "here is what your competition is charging."

## The vacancy math conversation

If you leave, your landlord doesn't just re-rent your unit the next morning. They eat lost rent while it sits, make-ready costs to repaint and clean, and the time or commission cost of leasing it again. On a $${rent.toLocaleString("en-US")}-a-month unit, a single month of vacancy plus turnover work typically erases more than a year of the increase they're asking you to swallow.

You don't need to lecture anyone — managers know this math better than you do. You just need to show, politely, that YOU know it: "Keeping a reliable resident at a fair number costs you less than a turnover" is the most persuasive sentence in rent negotiation.

## Making the ask

Name a specific number, not a feeling. Anchor against the market: with ${city} rents ${yoyPhrase}, a counter near your current rent — or splitting the difference on the proposed increase — is credible and routinely accepted.

Offer something in return: a prompt signature, a longer term if it helps them, continued on-time payment. And if the rent number truly can't move, redirect to non-rent items — parking, fees, a free month on a longer term. ${
    realConcessions.length > 0
      ? `Concessions are live in ${city} right now (for example, ${realConcessions[0].propertyName}: ${realConcessions[0].offerText}), which tells you owners are paying to fill units — that's negotiating room.`
      : `We're actively tracking concession offers across ${city}; where owners advertise move-in specials, renewal flexibility follows.`
  }

Close with a deadline of 5–7 business days and a genuine willingness to stay. The renters who win this conversation aren't the loudest — they're the ones holding the market data.`;

  const faq: { q: string; a: string }[] = [
    {
      q: `What's the median rent in ${city} right now?`,
      a: `Across the ${city} ZIP codes we track, the median asking rent is currently about $${rent.toLocaleString("en-US")} per month, with rents ${yoyPhrase}. Your building's submarket may sit above or below that — pull comps within a mile or two for the sharpest picture.`,
    },
    {
      q: `Is a rent increase negotiable at renewal in ${city}?`,
      a: `Almost always. A renewal increase is an opening offer. With ${city} rents ${yoyPhrase}, owners have a real financial incentive to keep paying tenants rather than risk a vacancy — that's your leverage, and it works best in writing.`,
    },
    {
      q: `What's a "normal" renewal increase in ${city}?`,
      a: `Compare any proposed increase to the market's own pace: ${city} rents are ${yoyPhrase}. An ask far above that pace isn't a market adjustment — it's a starting position you can counter with comps and a specific number.`,
    },
    {
      q: `When should I send my counter-offer letter?`,
      a: `Within a week of receiving the renewal notice, and ideally 4–8 weeks before your decision deadline. Leverage decays as the deadline approaches, because your credible alternative — moving — needs lead time.`,
    },
    {
      q: `Do I need a lawyer to negotiate my renewal?`,
      a: `No. This is a business conversation about price, not a dispute. The most effective renewal negotiations in ${city} are short, polite, written counters built on comparable listings and the cost a landlord avoids by keeping a good tenant.`,
    },
  ];

  return {
    howTo,
    faq,
    concessionSummary:
      realConcessions.length > 0
        ? `${realConcessions.length} active concession offer${realConcessions.length === 1 ? "" : "s"} documented in ${city} — owners are paying to fill units, which is negotiating room for renewing tenants.`
        : `We're tracking active concessions in ${city} — check back as our research team logs current move-in specials.`,
    metaDescription: `${city} rents are ${yoyPhrase} (median $${rent.toLocaleString("en-US")}). How to counter a renewal increase with comps, vacancy math, and a number that sticks.`,
  };
}
