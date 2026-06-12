import Link from "next/link";
import { notFound } from "next/navigation";
import CopyButton from "@/components/CopyButton";
import Footer from "@/components/Footer";
import OneClickButton from "@/components/checkout/OneClickButton";
import PurchasePixel from "@/components/PurchasePixel";
import { Card, Eyebrow, Headline, Section } from "@/components/ui";
import { RESPONSE_SCRIPTS, SEND_PLAYBOOK } from "@/lib/content/scripts";
import { getKitRequest, getOrder } from "@/lib/db";
import { signId, verifySignedId } from "@/lib/signed-links";

export const dynamic = "force-dynamic";

export default async function KitPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ t?: string }>;
}) {
  const { id } = await params;
  const { t } = await searchParams;
  if (!verifySignedId(id, "kit", t)) notFound();

  const kit = await getKitRequest(id);
  if (!kit) notFound();
  const order = await getOrder(kit.order_id);
  if (!order) notFound();

  const isDiy = order.product === "diy";

  // Not yet delivered → status page with SLA countdown
  if (kit.status !== "delivered") {
    const deadline = kit.sla_deadline ? new Date(kit.sla_deadline) : null;
    return (
      <main className="flex min-h-screen flex-col bg-cream">
        <Section tone="cream" className="flex-1 text-center">
          <Eyebrow>Kit in progress</Eyebrow>
          <Headline as="h1">We&apos;re building your kit right now.</Headline>
          <Card className="mx-auto mt-8 max-w-md">
            <p className="text-ink/70">Your kit arrives by</p>
            <p className="mt-2 font-display text-3xl font-semibold text-pine-700">
              {deadline
                ? deadline.toLocaleString("en-US", { weekday: "long", hour: "numeric", minute: "2-digit" })
                : "within 24 hours"}
            </p>
            <p className="mt-3 text-sm text-ink/50">
              A human reviews every kit before it ships. We&apos;ll email you the moment it&apos;s ready.
            </p>
          </Card>
        </Section>
        <Footer />
      </main>
    );
  }

  const pdfBase = `/api/kit/${kit.id}/pdf?t=${t}`;
  const r = kit.research;
  const syn = r.synthesis;
  const orderToken = signId(order.id, "order");

  return (
    <main className="flex min-h-screen flex-col bg-cream">
      {isDiy && (
        <PurchasePixel orderId={order.id} valueCents={order.amount_total} event="purchase_diy" />
      )}
      <Section tone="dark" className="!py-12">
        <Eyebrow>{isDiy ? "Your DIY Kit" : "Your Renewal Counter-Offer Kit"}</Eyebrow>
        <Headline as="h1" className="text-white">
          {isDiy ? "Your data + template are ready." : "Your letter is ready. Time to send it."}
        </Headline>
        {!isDiy && (
          <p className="mt-3 text-pine-200">
            Read it once. Tweak anything that doesn&apos;t sound like you. Then follow the Send
            Playbook below.
          </p>
        )}
      </Section>

      {/* THE LETTER */}
      <Section tone="white" className="!py-12">
        <h2 className="font-display text-2xl font-semibold">
          {isDiy ? "Your fill-in-the-blank letter" : "Your negotiation letter"}
        </h2>
        <Card className="mt-5 bg-cream">
          <pre className="font-sans text-[15px] leading-relaxed whitespace-pre-wrap text-ink/90">
            {kit.letter_text}
          </pre>
        </Card>
        <div className="mt-4 flex flex-wrap gap-3">
          <CopyButton text={kit.letter_text ?? ""} label="Copy letter" />
          <a
            href={`${pdfBase}&doc=letter`}
            className="rounded-full border-2 border-pine-700 px-6 py-2.5 font-semibold text-pine-700 transition hover:bg-pine-50"
          >
            Download PDF
          </a>
        </div>
      </Section>

      {/* MARKET LEVERAGE REPORT */}
      <Section tone="tint" className="!py-12">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-semibold">
            {isDiy ? "Your comp report" : "Market Leverage Report"}
          </h2>
          <a
            href={`${pdfBase}&doc=report`}
            className="rounded-full border-2 border-pine-700 px-5 py-2 text-sm font-semibold text-pine-700 transition hover:bg-pine-50"
          >
            Download PDF
          </a>
        </div>

        {syn && (
          <Card className="mt-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold tracking-wide text-pine-600 uppercase">Leverage Score</p>
              <p className="mt-1 text-ink/70">{syn.marketPosition}</p>
            </div>
            <p className="font-display text-5xl font-semibold text-pine-700">{syn.leverageScore}</p>
          </Card>
        )}

        {r.trends && (
          <Card className="mt-4">
            <p className="text-sm font-semibold tracking-wide text-pine-600 uppercase">
              ZIP trend — {r.trends.zip}
            </p>
            <p className="mt-1 text-ink/80">
              Median rent ${r.trends.medianRent.toLocaleString()}/mo ·{" "}
              {r.trends.yoyChangePct >= 0 ? "+" : ""}
              {r.trends.yoyChangePct}% year-over-year ({r.trends.direction}).{" "}
              {r.trends.vacancyNote}
            </p>
          </Card>
        )}

        {(r.comps?.length ?? 0) > 0 && (
          <Card className="mt-4 overflow-x-auto">
            <p className="text-sm font-semibold tracking-wide text-pine-600 uppercase">
              Comparable units ({r.comps!.length})
            </p>
            <table className="mt-3 w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-ink/50 uppercase">
                  <th className="pb-2">Address</th>
                  <th className="pb-2">Bd/Ba</th>
                  <th className="pb-2">Sqft</th>
                  <th className="pb-2">Rent</th>
                  <th className="pb-2">Distance</th>
                </tr>
              </thead>
              <tbody>
                {r.comps!.map((c, i) => (
                  <tr key={i} className="border-t border-pine-100">
                    <td className="py-2 pr-2">{c.address}</td>
                    <td className="py-2">{c.bedrooms}/{c.bathrooms}</td>
                    <td className="py-2">{c.sqft ?? "—"}</td>
                    <td className="py-2 font-semibold">${c.rent.toLocaleString()}</td>
                    <td className="py-2">{c.distanceMiles} mi</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}

        {(r.concessions?.length ?? 0) > 0 && (
          <Card className="mt-4">
            <p className="text-sm font-semibold tracking-wide text-pine-600 uppercase">
              Active concessions nearby
            </p>
            <ul className="mt-2 space-y-2">
              {r.concessions!.map((c, i) => (
                <li key={i} className="text-ink/80">
                  <strong>{c.propertyName}:</strong> {c.offerText}{" "}
                  <span className="text-xs text-ink/40">(seen {c.dateSeen})</span>
                </li>
              ))}
            </ul>
          </Card>
        )}

        {syn && (
          <Card className="mt-4 border-2 border-pine-700">
            <p className="text-sm font-semibold tracking-wide text-pine-600 uppercase">Vacancy math</p>
            <p className="mt-2 font-display text-2xl font-semibold text-pine-800">
              ≈ ${syn.vacancyMath.estimatedTurnoverCost.toLocaleString()} — what a turnover costs your landlord
            </p>
            <p className="mt-2 text-sm text-ink/60">{syn.vacancyMath.assumptions}</p>
          </Card>
        )}
      </Section>

      {/* SEND PLAYBOOK */}
      <Section tone="white" className="!py-12">
        <h2 className="font-display text-2xl font-semibold">Send Playbook</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {SEND_PLAYBOOK.map((step) => (
            <Card key={step.title}>
              <p className="font-display text-lg font-semibold text-pine-700">{step.title}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-ink/70">{step.body}</p>
            </Card>
          ))}
        </div>
      </Section>

      {/* RESPONSE SCRIPTS (bump) */}
      {order.bump_purchased && (
        <Section tone="tint" className="!py-12">
          <h2 className="font-display text-2xl font-semibold">Landlord Response Scripts</h2>
          <p className="mt-2 text-ink/60">
            The 5 ways managers respond — and exactly what to say back.
          </p>
          <div className="mt-5 space-y-4">
            {RESPONSE_SCRIPTS.map((sc) => (
              <Card key={sc.scenario}>
                <p className="font-display text-lg font-semibold">{sc.scenario}</p>
                <p className="mt-2 text-sm text-ink/50 italic">They say: {sc.theyText}</p>
                <p className="mt-3 text-[15px] leading-relaxed text-ink/85">{sc.youSay}</p>
              </Card>
            ))}
          </div>
        </Section>
      )}

      {/* NEXT STEP / UPSELL 1 CTA */}
      <Section tone="dark" className="!py-12">
        {order.upsell1 ? (
          <div className="text-center">
            <h2 className="font-display text-2xl font-semibold text-white">
              When your landlord replies, forward it to us.
            </h2>
            <p className="mx-auto mt-3 max-w-prose text-pine-200">
              You have <strong className="text-cash-400">We Handle the Back-and-Forth</strong> —
              send every landlord reply to{" "}
              <span className="font-mono text-cash-400">replies@negotiatemyrent.com</span> and
              we&apos;ll draft your counter within one business day.
            </p>
          </div>
        ) : !isDiy ? (
          <div className="mx-auto max-w-lg text-center">
            <h2 className="font-display text-2xl font-semibold text-white">
              Your landlord will respond. Want us to handle what comes next?
            </h2>
            <p className="mt-3 text-pine-200">
              Forward us every reply — we write up to 2 custom counter-letters and review your
              final offer before you sign. <strong className="text-cash-400">$149, one click.</strong>
            </p>
            <div className="mt-6">
              <OneClickButton
                endpoint="/api/upsell"
                orderId={order.id}
                token={orderToken}
                nextUrl={`/letter/${kit.id}?t=${t}`}
                label="Add We Handle the Back-and-Forth — $149"
              />
            </div>
          </div>
        ) : (
          <div className="text-center">
            <h2 className="font-display text-2xl font-semibold text-white">
              Want the custom letter + the guarantee?
            </h2>
            <p className="mx-auto mt-3 max-w-prose text-pine-200">
              Upgrade to the full Kit within 7 days and we&apos;ll credit your $49.
            </p>
            <Link
              href={`/checkout?upgradeFrom=${order.id}`}
              className="mt-6 inline-block rounded-full bg-pine-700 px-8 py-4 text-lg font-semibold text-white transition hover:bg-pine-600"
            >
              Upgrade — $100 (credit applied)
            </Link>
          </div>
        )}
      </Section>

      <Footer />
    </main>
  );
}
