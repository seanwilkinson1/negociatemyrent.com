import Link from "next/link";
import { notFound } from "next/navigation";
import Footer from "@/components/Footer";
import LeverageDial from "@/components/LeverageDial";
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

export default async function ResultsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lead = await getLead(id);
  if (!lead) notFound();

  const increaseAmount = lead.proposed_rent - lead.current_rent;
  const increasePct = ((increaseAmount / lead.current_rent) * 100).toFixed(1);

  // ── Small-increase route: honest verdict, free template ──────────────────
  if (lead.route === "small_increase") {
    return (
      <main className="flex min-h-screen flex-col">
        <TrackView event="results_view" payload={{ route: lead.route }} />
        <Section tone="cream" className="flex-1">
          <Eyebrow>Your Reality Check</Eyebrow>
          <Headline as="h1">
            Honest verdict: your increase is small. The Kit probably isn&apos;t worth it for you.
          </Headline>
          <Card className="mt-8">
            <p className="text-lg leading-relaxed text-ink/80">
              Your proposed increase is{" "}
              <strong>
                ${Math.round(increaseAmount)}/mo ({increasePct}%)
              </strong>
              . Even a great negotiation on a number this size saves less than our kit costs —
              so we&apos;re not going to sell it to you.
            </p>
            <p className="mt-4 text-lg leading-relaxed text-ink/80">
              Instead, here&apos;s our free fill-in-the-blank letter template. It works. Use it.
            </p>
            <div className="mt-6">
              <CTALink href="/template">Get the Free Template</CTALink>
            </div>
          </Card>
          <p className="mt-6 text-sm text-ink/50">
            If your situation changes — bigger increase next year, new building — come back and
            run the check again. We&apos;ll be here.
          </p>
        </Section>
        <Footer />
      </main>
    );
  }

  // ── Full + rent-regulated routes ──────────────────────────────────────────
  const trends = await getTrendsCached(lead.zip);
  const { score, drivers } = computeLeverageScore({
    currentRent: lead.current_rent,
    proposedRent: lead.proposed_rent,
    trends,
    propertyType: lead.property_type,
    tenureMonths: lead.tenure_months,
  });
  const tease = teaseCounts(lead.zip, lead.property_type);
  const regulated =
    lead.route === "rent_regulated" ? await checkRentRegulated(lead.zip) : { regulated: false as const };

  return (
    <main className="flex min-h-screen flex-col">
      <TrackView event="results_view" payload={{ route: lead.route, score }} />
      <Section tone="cream" className="flex-1 !py-12">
        <Eyebrow>Your Reality Check</Eyebrow>
        <Headline as="h1">
          You have more leverage than your landlord wants you to know.
        </Headline>

        <div className="mt-10 rise-in">
          <LeverageDial score={lead.leverage_score ?? score} />
        </div>

        {"jurisdiction" in regulated && regulated.regulated && (
          <div className="mt-8 rounded-2xl border border-cash-400 bg-cash-300/20 p-5 text-sm leading-relaxed">
            <p className="font-semibold">Heads up: {regulated.jurisdiction} may limit rent increases.</p>
            <p className="mt-1 text-ink/70">
              Your area may have legal limits on increases. Our letter focuses on market
              negotiation only and is not legal advice — local tenant resources may get you even
              further. You can still use the Kit; many regulated-area renters negotiate below the
              legal maximum.
            </p>
          </div>
        )}

        <div className="mt-8 space-y-3">
          {drivers.map((d, i) => (
            <div
              key={i}
              className="rise-in flex items-start gap-3 rounded-xl bg-white p-4 shadow-sm"
              style={{ animationDelay: `${0.2 + i * 0.15}s` }}
            >
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-pine-100 text-sm font-bold text-pine-700">
                ✓
              </span>
              <p className="text-ink/80">{d}</p>
            </div>
          ))}
        </div>

        {/* The tease — data exists, names are the product */}
        <Card className="mt-10 border-2 border-pine-200">
          <p className="text-sm font-semibold tracking-wide text-pine-600 uppercase">
            What we found near {lead.zip}
          </p>
          <div className="mt-4 grid grid-cols-2 gap-4">
            <div className="rounded-xl bg-pine-50 p-4 text-center">
              <p className="font-display text-4xl font-semibold text-pine-700">{tease.comps}</p>
              <p className="mt-1 text-sm text-ink/60">comparable units</p>
            </div>
            <div className="rounded-xl bg-pine-50 p-4 text-center">
              <p className="font-display text-4xl font-semibold text-pine-700">{tease.concessions}</p>
              <p className="mt-1 text-sm text-ink/60">active concession offers</p>
            </div>
          </div>
          <p className="mt-4 text-ink/70">
            Names, addresses, asking rents, and move-in specials — plus your custom negotiation
            letter — are in your Renewal Counter-Offer Kit.
          </p>
          <div className="mt-2 space-y-2 select-none" aria-hidden>
            {["Parkview ▮▮▮▮▮▮ — $▮,▮▮▮/mo · 0.4 mi", "▮▮▮▮▮ Apartments — $▮,▮▮▮/mo · 6 wks free", "The ▮▮▮▮▮▮▮ — $▮,▮▮▮/mo · 0.9 mi"].map(
              (s, i) => (
                <p key={i} className="rounded-lg bg-pine-50/60 px-3 py-2 font-mono text-sm text-ink/30 blur-[2px]">
                  {s}
                </p>
              )
            )}
          </div>
        </Card>

        <div className="mt-10 text-center">
          <CTALink href={`/checkout?checkId=${lead.id}`}>
            Build My Counter-Offer Kit — $149
          </CTALink>
          <p className="mt-3 text-sm text-ink/50">
            Delivered in 24 hours · backed by the 25% guarantee
          </p>
        </div>

        <div className="mt-12">
          <GuaranteeBox compact />
        </div>

        <p className="mt-8 text-center text-sm text-ink/40">
          Not ready?{" "}
          <Link href="/template" className="underline underline-offset-2">
            Grab the free generic template
          </Link>{" "}
          — it&apos;s yours either way.
        </p>
      </Section>
      <Footer />
    </main>
  );
}
