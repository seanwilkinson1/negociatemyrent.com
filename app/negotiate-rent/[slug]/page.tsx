import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Footer from "@/components/Footer";
import TrackView from "@/components/TrackView";
import CheckForm from "@/components/CheckForm";
import { Card, CTALink, Eyebrow, Headline, Section } from "@/components/ui";
import { env } from "@/lib/env";
import { getCityPageBySlug, listPublishedCityPages } from "@/lib/city/data";

export const revalidate = 604800; // weekly ISR
export const dynamicParams = true;

export async function generateStaticParams() {
  try {
    const pages = await listPublishedCityPages();
    return pages.map((p) => ({ slug: p.slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const page = await getCityPageBySlug(slug);
  if (!page || page.status !== "published") return {};
  const year = new Date().getFullYear();
  const title = `How to Negotiate a Rent Increase in ${page.city}, ${page.state} (${year} Data)`;
  const description =
    page.generated_content.metaDescription ??
    `${page.city} median rent is $${page.market_data.medianRent?.toLocaleString()} with rents ${page.market_data.direction}. How to counter your renewal increase with real data.`;
  const url = `${env.baseUrl()}/negotiate-rent/${page.slug}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: "article" },
  };
}

/** Markdown-lite renderer: ## headings + paragraphs. */
function Editorial({ text }: { text: string }) {
  const blocks = text.split(/\n\n+/);
  return (
    <div className="space-y-5">
      {blocks.map((block, i) =>
        block.startsWith("## ") ? (
          <h3 key={i} className="font-display pt-3 text-2xl font-semibold">
            {block.slice(3)}
          </h3>
        ) : (
          <p key={i} className="leading-relaxed text-ink/80">
            {block}
          </p>
        )
      )}
    </div>
  );
}

const INCREASE_SCENARIOS = [3, 5, 8, 10];

export default async function CityPagePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await getCityPageBySlug(slug);
  if (!page || page.status !== "published") notFound();

  const md = page.market_data;
  const gc = page.generated_content;
  const yoy = md.yoyChangePct ?? 0;
  const realConcessions = (md.concessions ?? []).filter((c) => !c.needs_research && c.offerText);
  const year = new Date().getFullYear();

  // JSON-LD: Article + FAQPage
  const url = `${env.baseUrl()}/negotiate-rent/${page.slug}`;
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: `How to Negotiate a Rent Increase in ${page.city}, ${page.state} (${year} Data)`,
      description: gc.metaDescription,
      url,
      dateModified: page.updated_at,
      author: { "@type": "Organization", name: "NegotiateMyRent" },
    },
    ...(gc.faq?.length
      ? [
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: gc.faq.map((f) => ({
              "@type": "Question",
              name: f.q,
              acceptedAnswer: { "@type": "Answer", text: f.a },
            })),
          },
        ]
      : []),
  ];

  const trendPhrase =
    md.direction === "falling"
      ? `down ${Math.abs(yoy).toFixed(1)}% YoY`
      : md.direction === "flat"
        ? `${yoy >= 0 ? "+" : ""}${yoy.toFixed(1)}% YoY (flat)`
        : `+${yoy.toFixed(1)}% YoY`;

  return (
    <main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <TrackView event="city_page_view" payload={{ slug: page.slug }} />

      {/* 1 — HERO */}
      <Section tone="dark" className="pt-16 sm:pt-24">
        <Eyebrow>
          {page.city}, {page.state} · updated {md.dataDate ?? "recently"}
        </Eyebrow>
        <Headline as="h1" className="text-white">
          Negotiating a rent increase in {page.city}? The data is on your side.
        </Headline>
        <div className="mt-8 flex flex-wrap gap-3">
          {md.medianRent && (
            <div className="figure rounded border border-paper/20 px-4 py-2 text-sm">
              <span className="text-paper/50">Median rent</span>{" "}
              <strong className="text-paper">${md.medianRent.toLocaleString()}/mo</strong>
            </div>
          )}
          <div className="figure rounded border border-paper/20 px-4 py-2 text-sm">
            <span className="text-paper/50">Trend</span>{" "}
            <strong className="text-paper">{trendPhrase}</strong>
          </div>
          <div className="figure rounded border border-paper/20 px-4 py-2 text-sm">
            <span className="text-paper/50">Concessions</span>{" "}
            <strong className="text-paper">
              {realConcessions.length > 0 ? `${realConcessions.length} active tracked` : "tracking"}
            </strong>
          </div>
        </div>
      </Section>

      {/* 2 — MARKET SNAPSHOT */}
      <Section tone="cream">
        <Eyebrow>Market snapshot</Eyebrow>
        <Headline>What {page.city} rents are actually doing</Headline>
        {md.leverageRead && (
          <p className="mt-4 rounded-xl border-2 border-pine-700 bg-pine-50 px-5 py-4 text-lg font-semibold text-pine-800">
            Our read: {md.leverageRead}.
          </p>
        )}
        {(md.perZip?.length ?? 0) > 0 && (
          <Card className="mt-6 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-ink/50 uppercase">
                  <th className="pb-2">ZIP</th>
                  <th className="pb-2">Median rent</th>
                  <th className="pb-2">YoY change</th>
                  <th className="pb-2">Trend</th>
                </tr>
              </thead>
              <tbody>
                {md.perZip!.map((z) => (
                  <tr key={z.zip} className="border-t border-pine-100">
                    <td className="py-2 font-mono">{z.zip}</td>
                    <td className="py-2 font-semibold">${z.medianRent.toLocaleString()}</td>
                    <td className="py-2">{z.yoyChangePct >= 0 ? "+" : ""}{z.yoyChangePct.toFixed(1)}%</td>
                    <td className="py-2" aria-hidden>
                      <span className="inline-block h-2 rounded-full bg-pine-300" style={{ width: `${Math.min(80, Math.max(8, 40 + z.yoyChangePct * 8))}px` }} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-xs text-ink/40">
              Source: market data across representative {page.city} ZIPs, cached weekly. No estimates invented — if a ZIP has no data, it isn&apos;t shown.
            </p>
          </Card>
        )}
      </Section>

      {/* 3 — NORMAL INCREASE TABLE */}
      <Section tone="white">
        <Eyebrow>Reality check</Eyebrow>
        <Headline>What a &quot;normal&quot; increase looks like here</Headline>
        <p className="mt-3 text-ink/70">
          {page.city} rents moved {trendPhrase}. Here&apos;s how common renewal asks compare:
        </p>
        <Card className="mt-6 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-ink/50 uppercase">
                <th className="pb-2">Proposed increase</th>
                <th className="pb-2">vs. market trend</th>
                <th className="pb-2">Verdict</th>
              </tr>
            </thead>
            <tbody>
              {INCREASE_SCENARIOS.map((pct) => {
                const multiple = yoy > 0.4 ? pct / yoy : null;
                const aggressive = pct > Math.max(yoy, 0) + 2;
                return (
                  <tr key={pct} className="border-t border-pine-100">
                    <td className="py-2.5 font-semibold">+{pct}%</td>
                    <td className="py-2.5">
                      {multiple
                        ? `${multiple.toFixed(1)}x the market's pace`
                        : md.direction === "falling"
                          ? "an increase in a falling market"
                          : "far above a flat market"}
                    </td>
                    <td className={`py-2.5 ${aggressive ? "font-semibold text-pine-700" : "text-ink/60"}`}>
                      {aggressive ? "Strong case to push back" : "Closer to market — negotiate the extras"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      </Section>

      {/* 4 — CONCESSION CLIMATE */}
      <Section tone="tint">
        <Eyebrow>Concession climate</Eyebrow>
        <Headline>What {page.city} landlords are giving away</Headline>
        {gc.concessionSummary && <p className="mt-3 text-lg text-ink/70">{gc.concessionSummary}</p>}
        {realConcessions.length > 0 ? (
          <div className="mt-6 space-y-3">
            {realConcessions.map((c, i) => (
              <Card key={i}>
                <p className="font-semibold">{c.propertyName}</p>
                <p className="text-ink/70">{c.offerText}</p>
                <p className="mt-1 text-xs text-ink/40">documented {c.dateSeen}</p>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="mt-6 border-dashed">
            <p className="text-ink/60">
              We&apos;re tracking active concessions in {page.city} — our research team logs
              move-in specials and renewal incentives as they appear. Concessions at nearby
              properties are negotiating leverage for renewing tenants.
            </p>
          </Card>
        )}
      </Section>

      {/* 5 — EDITORIAL */}
      {gc.howTo && (
        <Section tone="white">
          <Eyebrow>The playbook</Eyebrow>
          <Headline>How to negotiate your {page.city} renewal</Headline>
          <div className="mt-6">
            <Editorial text={gc.howTo} />
          </div>
        </Section>
      )}

      {/* 6 — EMBEDDED REALITY CHECK */}
      <Section tone="dark">
        <Eyebrow>Free · 60 seconds</Eyebrow>
        <Headline className="text-white">Check your {page.city} leverage right now</Headline>
        <p className="mt-3 text-paper/70">
          Your ZIP, your rent, the proposed increase — we&apos;ll score your negotiating
          position against live market data.
        </p>
        <div className="mt-8 rounded-3xl bg-white p-6 sm:p-8">
          <CheckForm sourceCityPage={page.slug} zipPlaceholder={page.hero_zip_list[0]} />
        </div>
      </Section>

      {/* 7 — FAQ */}
      {(gc.faq?.length ?? 0) > 0 && (
        <Section tone="cream">
          <Eyebrow>FAQ</Eyebrow>
          <Headline>{page.city} renters ask</Headline>
          <div className="mt-6 space-y-3">
            {gc.faq!.map((f) => (
              <details key={f.q} className="group rounded-xl border border-pine-100 bg-white p-5 open:bg-pine-50">
                <summary className="cursor-pointer list-none font-semibold">
                  <span className="flex items-center justify-between gap-4">
                    {f.q}
                    <span className="text-paper/40 transition-transform group-open:rotate-45">+</span>
                  </span>
                </summary>
                <p className="mt-3 text-ink/70">{f.a}</p>
              </details>
            ))}
          </div>
        </Section>
      )}

      {/* 8 — CTA BAND */}
      <Section tone="dark" className="text-center">
        <Headline className="text-white">Don&apos;t sign the renewal yet.</Headline>
        <p className="mx-auto mt-3 max-w-prose text-paper/70">
          The Renewal Counter-Offer Kit: a custom letter for your exact unit, named comps,
          concession intel, and vacancy math — delivered in 24 hours, backed by the 25%
          guarantee. <strong className="text-paper">$149.</strong>
        </p>
        <div className="mt-7">
          <CTALink href="/check">Check my leverage — free</CTALink>
        </div>
        <p className="mt-8 text-sm text-paper/40">
          <Link href="/negotiate-rent" className="underline underline-offset-2">All city guides</Link>
          {" · "}
          <Link href="/template" className="underline underline-offset-2">Free letter template</Link>
        </p>
      </Section>

      <Footer />
    </main>
  );
}
