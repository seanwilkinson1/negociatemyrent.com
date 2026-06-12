import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/Footer";
import { Card, CTALink, Eyebrow, Headline, Section } from "@/components/ui";
import { env } from "@/lib/env";
import { listPublishedCityPages } from "@/lib/city/data";

export const revalidate = 86400; // daily

export const metadata: Metadata = {
  title: "Rent Negotiation Guides by City — NegotiateMyRent",
  description:
    "City-by-city data on rent trends, concessions, and exactly how to counter a lease-renewal increase. Real market numbers, no legal jargon.",
  alternates: { canonical: `${env.baseUrl()}/negotiate-rent` },
};

export default async function CityHubPage() {
  const pages = await listPublishedCityPages();

  return (
    <main className="flex min-h-screen flex-col">
      <Section tone="dark" className="pt-16 sm:pt-24">
        <Eyebrow>City guides</Eyebrow>
        <Headline as="h1" className="text-white">
          Rent negotiation, city by city.
        </Headline>
        <p className="mt-4 max-w-prose text-lg text-pine-200">
          Live market data, concession intel, and the exact playbook for countering a renewal
          increase where you live.
        </p>
      </Section>

      <Section tone="cream" className="flex-1">
        {pages.length === 0 ? (
          <p className="text-center text-ink/50">City guides are launching soon — check back shortly.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {pages.map((p) => (
              <Link key={p.slug} href={`/negotiate-rent/${p.slug}`}>
                <Card className="h-full transition hover:border-pine-400 hover:shadow-md">
                  <p className="font-display text-xl font-semibold">
                    {p.city}, {p.state}
                  </p>
                  {p.market_data.medianRent && (
                    <p className="mt-1 text-sm text-ink/60">
                      Median ${p.market_data.medianRent.toLocaleString()}/mo ·{" "}
                      {(p.market_data.yoyChangePct ?? 0) >= 0 ? "+" : ""}
                      {(p.market_data.yoyChangePct ?? 0).toFixed(1)}% YoY
                    </p>
                  )}
                  <p className="mt-2 text-sm font-semibold text-pine-700">Read the {p.city} guide →</p>
                </Card>
              </Link>
            ))}
          </div>
        )}

        <div className="mt-12 rounded-2xl bg-pine-950 p-7 text-center text-white">
          <p className="font-display text-2xl font-semibold">Your city not here yet?</p>
          <p className="mx-auto mt-2 max-w-prose text-pine-200">
            The free Reality Check works for every US ZIP — leverage score, market trend, and
            comp counts in 60 seconds.
          </p>
          <div className="mt-5">
            <CTALink href="/check">Check My Leverage — Free</CTALink>
          </div>
        </div>
      </Section>
      <Footer />
    </main>
  );
}
