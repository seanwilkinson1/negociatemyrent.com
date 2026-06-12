import { getKitRequest, updateKitRequest } from "@/lib/db";
import { getMarketDataProvider, getTrendsCached } from "@/lib/market";
import type { KitRequest, ResearchData } from "@/lib/types";
import { getConcessionScraper } from "./concessions";
import { generateLetter } from "./letter";
import { synthesizeLeverage } from "./synthesis";

/**
 * The research pipeline (Stages A–D). Each stage persists intermediate
 * output to kit_requests.research so the admin sees progress and a crash
 * can resume by re-running.
 *
 *   A. RentCast pull (estimate, comps, trends — cached)
 *   B. Concession intel (admin-assisted in v1; ConcessionScraper stub)
 *   C. Leverage synthesis (Claude)
 *   D. Letter generation (Claude + guardrail validator)
 *
 * Stage E (report assembly: web view + PDFs) happens at delivery time.
 * Re-running synthesis/letter after the admin adds concessions is done via
 * the admin "regenerate" endpoints, which call the exported stage fns.
 */

function logStage(research: ResearchData, stage: string, note?: string): ResearchData {
  return {
    ...research,
    stageLog: [...(research.stageLog ?? []), { stage, at: new Date().toISOString(), note }],
  };
}

export async function runResearchPipeline(kitId: string): Promise<void> {
  const kit = await getKitRequest(kitId);
  if (!kit?.intake) throw new Error(`kit ${kitId} missing intake`);
  const intake = kit.intake;

  // ── Stage A — market data pull ─────────────────────────────────────────
  let research: ResearchData = kit.research ?? {};
  const provider = getMarketDataProvider();
  const address = `${intake.street_address}, ${intake.city}, ${intake.state} ${intake.zip}`;

  try {
    const [rentEstimate, comps, trends] = await Promise.all([
      provider.getRentEstimate({
        address,
        zip: intake.zip,
        bedrooms: intake.bedrooms,
        bathrooms: intake.bathrooms,
        propertyType: "apartment",
      }),
      provider.getComps({
        address,
        zip: intake.zip,
        bedrooms: intake.bedrooms,
        bathrooms: intake.bathrooms,
        propertyType: "apartment",
        radiusMiles: 2,
        limit: 10,
      }),
      getTrendsCached(intake.zip),
    ]);
    research = logStage({ ...research, rentEstimate, comps, trends }, "A_rentcast");
  } catch (e) {
    research = logStage(research, "A_rentcast", `FAILED: ${e instanceof Error ? e.message : e}`);
  }
  await updateKitRequest(kitId, { research });

  // ── Stage B — concession intel (auto-scraper stub; admin fills in v1) ──
  try {
    const scraper = getConcessionScraper();
    const auto = await scraper.findConcessions({ intake, comps: research.comps ?? [] });
    research = logStage(
      { ...research, concessions: [...(research.concessions ?? []), ...auto] },
      "B_concessions",
      auto.length === 0 ? "manual entry — see admin panel" : `${auto.length} found automatically`
    );
  } catch (e) {
    research = logStage(research, "B_concessions", `FAILED: ${e instanceof Error ? e.message : e}`);
  }
  await updateKitRequest(kitId, { research, status: "research_done" });

  // ── Stages C + D ────────────────────────────────────────────────────────
  await runSynthesisAndLetter(kitId);
}

/** Stages C+D, callable independently (admin "regenerate" after adding concessions). */
export async function runSynthesisAndLetter(kitId: string): Promise<void> {
  const kit = await getKitRequest(kitId);
  if (!kit?.intake) throw new Error(`kit ${kitId} missing intake`);

  // Stage C — synthesis
  let research = kit.research ?? {};
  const synthesis = await synthesizeLeverage(kit.intake, research, kit.rent_regulated);
  research = logStage({ ...research, synthesis }, "C_synthesis");
  await updateKitRequest(kitId, { research });

  // Stage D — letter + validator
  await runLetterOnly(kitId);
}

/** Stage D only (admin "regenerate letter" without re-synthesizing). */
export async function runLetterOnly(kitId: string): Promise<void> {
  const kit = await getKitRequest(kitId);
  if (!kit?.intake) throw new Error(`kit ${kitId} missing intake`);
  const research = kit.research ?? {};
  if (!research.synthesis) throw new Error(`kit ${kitId} has no synthesis — run Stage C first`);

  const { letter, flags } = await generateLetter({
    intake: kit.intake,
    research,
    synthesis: research.synthesis,
  });

  const versions = [
    ...(kit.letter_versions ?? []),
    { text: letter, at: new Date().toISOString(), source: "ai" as const },
  ];

  await updateKitRequest(kitId, {
    research: logStage(research, "D_letter", flags.length ? `VALIDATOR FLAGS: ${flags.join("; ")}` : "validated clean"),
    letter_text: letter,
    letter_versions: versions,
    status: "letter_drafted",
    validator_flags: flags,
  });
}

export type { KitRequest };
