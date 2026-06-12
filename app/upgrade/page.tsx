import Link from "next/link";
import { notFound } from "next/navigation";
import TrackView from "@/components/TrackView";
import PurchasePixel from "@/components/PurchasePixel";
import OneClickButton from "@/components/checkout/OneClickButton";
import ResolvePayment from "@/components/checkout/ResolvePayment";
import { getOrder } from "@/lib/db";
import { verifySignedId } from "@/lib/signed-links";

export const dynamic = "force-dynamic";

export default async function UpgradePage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string; t?: string; payment_intent?: string }>;
}) {
  const { order: orderId, t, payment_intent } = await searchParams;

  // Real-mode Stripe redirect lands here first — resolve then re-enter.
  if (payment_intent) return <ResolvePayment paymentIntentId={payment_intent} />;

  if (!orderId || !verifySignedId(orderId, "order", t)) notFound();
  const order = await getOrder(orderId);
  if (!order) notFound();

  const next = `/radar?order=${orderId}&t=${t}`;

  return (
    <main className="flex min-h-screen flex-col bg-cream">
      <TrackView event="upsell1_view" />
      <PurchasePixel orderId={order.id} valueCents={order.amount_total} event="purchase_kit" />
      <div className="mx-auto w-full max-w-xl flex-1 px-5 py-12 sm:py-16">
        <p className="text-sm font-semibold tracking-[0.18em] text-pine-600 uppercase">
          Order confirmed ✓ &nbsp;·&nbsp; One-time offer
        </p>
        <h1 className="mt-3 font-display text-3xl leading-tight font-semibold sm:text-4xl">
          Your landlord <em>will</em> respond. Want us in your corner for the whole fight?
        </h1>
        <p className="mt-4 text-lg text-ink/70">
          The first letter starts the negotiation. The back-and-forth wins it. Most landlords
          counter with a stall, a partial concession, or a &quot;corporate says no&quot; — and
          how you reply determines your final number.
        </p>

        <div className="mt-8 rounded-2xl border-2 border-pine-700 bg-white p-6 sm:p-7">
          <p className="font-display text-2xl font-semibold">
            We Handle the Back-and-Forth — <span className="text-pine-700">$149</span>
          </p>
          <ul className="mt-4 space-y-3 text-ink/80">
            <li className="flex gap-3">
              <span className="text-pine-600">✓</span> Forward us <strong>every landlord reply</strong> for this negotiation
            </li>
            <li className="flex gap-3">
              <span className="text-pine-600">✓</span> We write <strong>up to 2 custom counter-letters</strong> matched to their exact response
            </li>
            <li className="flex gap-3">
              <span className="text-pine-600">✓</span> We <strong>review your final offer</strong> before you sign — so you know you got everything available
            </li>
          </ul>
          <div className="mt-6">
            <OneClickButton
              endpoint="/api/upsell"
              orderId={order.id}
              token={t!}
              nextUrl={next}
              label="Add It — One Click, $149"
              processingLabel="Adding to your order…"
            />
          </div>
          <p className="mt-3 text-center text-xs text-ink/40">
            Charged to the card you just used. No forms.
          </p>
        </div>

        <p className="mt-6 text-center">
          <Link href={next} className="text-sm text-ink/50 underline underline-offset-2">
            No thanks, I&apos;ll handle replies myself
          </Link>
        </p>
      </div>
    </main>
  );
}
