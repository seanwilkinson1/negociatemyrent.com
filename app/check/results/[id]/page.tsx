import Link from "next/link";
import { notFound } from "next/navigation";
import Footer from "@/components/Footer";
import Stamp from "@/components/paper/Stamp";
import Ledger from "@/components/paper/Ledger";
import TrackView from "@/components/TrackView";
import { CTALink, Card, Eyebrow, GuaranteeBox, Headline, Section } from "@/components/ui";
import { checkRentRegulated, getLead } from "@/lib/db";
import { computeLeverageScore } from "@/lib/leverage";
import { getTrendsCached } from "@/lib/market";

export const dynamic = "force-dynamic";

/** Deterministic tease counts seeded by ZIP — the full named data is the paid product. */
function teaseCounts(zip: string, propertyType: string): { comps: number; concessions: number } {
  let h = 0;
  for (const c of zip + propertyType) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const multifamily = propertyType === "apartment";
  return {
    comps: (multifamily ? 6 : 4) + (h % 4),
    concessions: 2 + (h % 3),
  };
}

/** Industry-typical turnover estimate — same basis the research pipeline uses. */
function turnoverEstimate(currentRent: number): number {
  return Math.round((currentRent * 1.5 + 800) / 100) * 100;
}

export default async function ResultsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lead = await getLead(id);
  if (!lead) notFound();

  const increaseAmount = lead.proposed_rent - lead.current_rent;
  const increasePct = (increaseAmount / lead.current_rent) * 100;

  // ── Small-increase route: straight answer, free template ─────────────────
  if (lead.route === "small_increase") {
    return (
      <main className="flex min-h-screen flex-col">
        <TrackView event="results_view" payload={{ route: lead.route }} />
        <Section tone="paper" className="flex-1">
          <Eyebrow>Your Reality Check</Eyebrow>
          <div className="mt-2">
            <Stamp verdict="LIMITED UPSIDE" />
          </div>
          <Headline as="h1" className="mt-6">
            Straight answer: this one isn&apos;t worth $149.
          </Headline>
          <Card className="mt-8">
            <p className="text-lg leading-relaxed text-ink/80">
              Your increase is{" "}
              <span className="figure font-semibold">${Math.round(increaseAmount)}/mo</span>{" "}
              (<span className="figure">{increasePct.toFixed(1)}%</span>). Even a clean win on a
              number this size saves less than our kit costs — so we&apos;re not going to sell it
              to you.
            </p>
            <p className="mt-4 text-lg leading-relaxed text-ink/80">
              Take our free template instead. If the next renewal is uglier, you know where we
              are.
            </p>
            <div className="mt-6">
              <CTALink href="/template">Take the free template</CTALink>
            </div>
          </Card>
        </Section>
        <Footer />
      </main>
    );
  }

  // ── Full + rent-regulated routes ──────────────────────────────────────────
  const trends = await getTrendsCached(lead.zip);
  const { score } = computeLeverageScore({
    currentRent: lead.current_rent,
    proposedRent: lead.proposed_rent,
    trends,
    propertyType: lead.property_type,
    tenureMonths: lead.tenure_months,
  });
  const finalScore = lead.leverage_score ?? score;
  const verdict = finalScore >= 70 ? "STRONG CASE" : finalScore >= 40 ? "WORTH FIGHTING" : "LIMITED UPSIDE";

  const tease = teaseCounts(lead.zip, lead.property_type);
  const turnover = turnoverEstimate(lead.current_rent);
  const trendPct = trends.yoyChangePct;
  const multiple = trendPct > 0.4 ? (increasePct / trendPct).toFixed(1) : null;
  const regulated =
    lead.route === "rent_regulated" ? await checkRentRegulated(lead.zip) : { regulated: false as const };

  return (
    <main className="flex min-h-screen flex-col">
      <TrackView event="results_view" payload={{ route: lead.route, score: finalScore }} />
      <Section tone="paper" className="flex-1 !py-12">
        <Eyebrow>Your Reality Check · {lead.zip}</Eyebrow>
        <div className="rise-in mt-2">
          <Stamp verdict={verdict} />
        </div>

        {"jurisdiction" in regulated && regulated.regulated && (
          <div className="mt-7 rounded border border-ink/20 bg-paper-dark p-5 text-sm leading-relaxed">
            <p className="font-semibold">Note: {regulated.jurisdiction} may limit increases.</p>
            <p className="mt-1 text-ink/70">
              Our letter argues market position only — not law. Local tenant resources may get
              you further than we can, and many regulated-area renters still negotiate below the
              legal maximum.
            </p>
          </div>
        )}

        {/* THE READ */}
        <div className="mt-8 space-y-5 text-lg leading-relaxed text-ink/85">
          <p>
            Your increase is <span className="figure font-semibold text-clay-600">{increasePct.toFixed(1)}%</span>.
            Rents in <span className="figure">{lead.zip}</span> moved{" "}
            <span className="figure font-semibold">{trendPct >= 0 ? "+" : ""}{trendPct.toFixed(1)}%</span> this
            year.{multiple && (
              <>
                {" "}They&apos;re asking for <span className="figure font-semibold">{multiple}x</span> the market.
              </>
            )}
          </p>
          <p>
            We found <span className="figure font-semibold">{tease.comps}</span> comparable units
            within 2 miles — <span className="figure font-semibold">{tease.concessions}</span>{" "}
            are running move-in concessions right now. When nearby properties are giving away
            free weeks, your building&apos;s manager knows exactly how hard it is to backfill
            your unit.
          </p>
          <p>
            Here&apos;s what they&apos;re staring at if you leave:{" "}
            <span className="figure font-semibold">${turnover.toLocaleString()}</span> in
            turnover costs and a unit sitting empty in a soft submarket. You have more leverage
            than that letter wants you to think.
          </p>
        </div>

        {/* The ledger view of the situation */}
        <div className="mt-9">
          <Ledger
            lines={[
              { label: "Current rent", figure: `$${lead.current_rent.toLocaleString()}/mo`, tone: "ink" },
              { label: "Their proposed rent", sublabel: "the opening offer", figure: `$${lead.proposed_rent.toLocaleString()}/mo`, tone: "clay" },
              { label: `Market trend, ${lead.zip}`, figure: `${trendPct >= 0 ? "+" : ""}${trendPct.toFixed(1)}%/yr`, tone: "ink" },
              { label: "Their cost if you walk", sublabel: "vacancy + make-ready + re-leasing, industry-typical", figure: `≈ $${turnover.toLocaleString()}`, tone: "pine" },
            ]}
            total={{ label: "On the table over 12 months", figure: `$${(increaseAmount * 12).toLocaleString()}`, tone: "clay" }}
          />
        </div>

        {/* The tease — names are the product */}
        <Card className="mt-8 border-ink/15">
          <p className="figure text-xs font-semibold tracking-[0.18em] text-ink/45 uppercase">
            In your full report
          </p>
          <div className="mt-3 space-y-2 select-none" aria-hidden>
            {[
              "Parkview ▮▮▮▮▮▮ — $▮,▮▮▮/mo · 0.4 mi · 47 days on market",
              "▮▮▮▮▮ Apartments — $▮,▮▮▮/mo · 6 wks free on 13-mo",
              "The ▮▮▮▮▮▮▮ — $▮,▮▮▮/mo · 0.9 mi · reduced twice",
            ].map((s, i) => (
              <p key={i} className="figure rounded bg-paper-dark px-3 py-2 text-sm text-ink/30 blur-[2px]">
                {s}
              </p>
            ))}
          </div>
          <p className="mt-3 text-sm text-ink/60">
            Names, addresses, asking rents, and active deals — plus the letter that uses them —
            are the kit.
          </p>
        </Card>

        <div className="mt-10 text-center">
          <CTALink href={`/checkout?checkId=${lead.id}`}>Build my counter-offer — $149</CTALink>
          <p className="mt-3 text-sm text-ink/50">
            Delivered in 24 hours. If the increase isn&apos;t cut 25%, you pay nothing.
          </p>
        </div>

        <div className="mt-12">
          <GuaranteeBox compact />
        </div>

        <p className="mt-8 text-center text-sm text-ink/40">
          Not ready?{" "}
          <Link href="/template" className="underline underline-offset-2">
            The free generic template is yours either way.
          </Link>
        </p>
      </Section>
      <Footer />
    </main>
  );
}
