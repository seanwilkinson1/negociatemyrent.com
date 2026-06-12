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
    <main className="flex min-h-screen flex-col bg-paper">
      <TrackView event="upsell1_view" />
      <PurchasePixel orderId={order.id} valueCents={order.amount_total} event="purchase_kit" />
      <div className="mx-auto w-full max-w-xl flex-1 px-5 py-12 sm:py-16">
        <p className="figure text-xs font-semibold tracking-[0.22em] text-pine-600 uppercase">
          Order confirmed · one-time offer
        </p>
        <h1 className="mt-3 font-display text-3xl leading-[1.12] font-medium sm:text-4xl">
          They&apos;re going to respond. We&apos;ve been the person responding.
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-ink/70">
          Most negotiations are won in the second email, not the first. Forward us every reply
          your manager sends — we&apos;ll write up to two counter-letters and review the final
          offer before you sign anything. You stay in the driver&apos;s seat. We stay in your
          corner. <span className="figure font-semibold text-ink">$149</span>, one time.
        </p>

        <div className="mt-8 rounded border-2 border-pine-700 bg-white p-6 sm:p-7">
          <p className="font-display text-2xl font-medium">
            We Handle the Back-and-Forth — <span className="figure font-semibold text-pine-700">$149</span>
          </p>
          <div className="mt-4 rounded border border-ink/10">
            {[
              ["Every landlord reply, read by us", "Forward each response for this negotiation as it lands."],
              ["Up to 2 custom counter-letters", "Matched to exactly which of the five responses they ran."],
              ["Final-offer review before you sign", "So you know you got everything that was on the menu."],
            ].map(([label, sub]) => (
              <div key={label} className="ledger-row px-4 py-3">
                <p className="text-[15px] font-medium">{label}</p>
                <p className="mt-0.5 text-xs text-ink/50">{sub}</p>
              </div>
            ))}
          </div>
          <div className="mt-6">
            <OneClickButton
              endpoint="/api/upsell"
              orderId={order.id}
              token={t!}
              nextUrl={next}
              label="Add it — one click, $149"
              processingLabel="Adding to your order…"
            />
          </div>
          <p className="mt-3 text-center text-xs text-ink/40">
            Charged to the card you just used. No forms.
          </p>
        </div>

        <p className="mt-6 text-center">
          <Link href={next} className="text-sm text-ink/50 underline underline-offset-2">
            No thanks — I&apos;ll handle their replies myself.
          </Link>
        </p>
      </div>
    </main>
  );
}
