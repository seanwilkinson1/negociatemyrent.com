import Link from "next/link";
import { notFound } from "next/navigation";
import TrackView from "@/components/TrackView";
import OneClickButton from "@/components/checkout/OneClickButton";
import { getOrder } from "@/lib/db";
import { verifySignedId } from "@/lib/signed-links";

export const dynamic = "force-dynamic";

export default async function RadarPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string; t?: string }>;
}) {
  const { order: orderId, t } = await searchParams;
  if (!orderId || !verifySignedId(orderId, "order", t)) notFound();
  const order = await getOrder(orderId);
  if (!order) notFound();

  const next = `/welcome?order=${orderId}&t=${t}`;

  return (
    <main className="flex min-h-screen flex-col bg-paper">
      <TrackView event="radar_view" />
      <div className="mx-auto w-full max-w-xl flex-1 px-5 py-12 sm:py-16">
        <p className="text-sm font-semibold tracking-[0.18em] text-pine-600 uppercase">
          Last step before your intake
        </p>
        <h1 className="mt-3 font-display text-3xl leading-tight font-semibold sm:text-4xl">
          This negotiation ends. Renewal season doesn&apos;t.
        </h1>
        <p className="mt-4 text-lg text-ink/70">
          Next year there will be another renewal letter. With Renewal Radar, you&apos;ll never
          face one unprepared again.
        </p>

        <div className="mt-8 rounded-2xl border-2 border-pine-700 bg-white p-6 sm:p-7">
          <p className="font-display text-2xl font-semibold">
            Renewal Radar — <span className="text-pine-700">$69/yr</span>
          </p>
          <ul className="mt-4 space-y-3 text-ink/80">
            <li className="flex gap-3">
              <span className="figure text-pine-600">—</span>
              <span>
                <strong>60 days before every future renewal</strong>, we automatically re-run
                your full market analysis
              </span>
            </li>
            <li className="flex gap-3">
              <span className="figure text-pine-600">—</span>
              <span>
                Your next negotiation letter, <strong>pre-drafted and waiting</strong> before the
                renewal notice even arrives
              </span>
            </li>
            <li className="flex gap-3">
              <span className="figure text-pine-600">—</span>
              <span>Cancel anytime — one email</span>
            </li>
          </ul>
          <div className="mt-6">
            <OneClickButton
              endpoint="/api/radar"
              orderId={order.id}
              token={t!}
              nextUrl={next}
              label="Turn on Renewal Radar — $69/yr"
              processingLabel="Activating…"
            />
          </div>
          <p className="mt-3 text-center text-xs text-ink/40">
            Annual subscription on your saved card. Renews yearly until you cancel.
          </p>
        </div>

        <p className="mt-6 text-center">
          <Link href={next} className="text-sm text-ink/50 underline underline-offset-2">
            Skip — take me to my intake form
          </Link>
        </p>
      </div>
    </main>
  );
}
