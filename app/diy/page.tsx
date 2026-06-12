import Footer from "@/components/Footer";
import DiyForm from "@/components/checkout/DiyForm";
import { getLead } from "@/lib/db";
import { env, useMock } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function DiyPage({
  searchParams,
}: {
  searchParams: Promise<{ checkId?: string }>;
}) {
  const { checkId } = await searchParams;
  const lead = checkId ? await getLead(checkId) : null;

  return (
    <main className="flex min-h-screen flex-col bg-cream">
      <div className="mx-auto w-full max-w-xl flex-1 px-5 py-12 sm:py-16">
        <p className="text-sm font-semibold tracking-[0.18em] text-pine-600 uppercase">
          The DIY option
        </p>
        <h1 className="mt-3 font-display text-3xl leading-tight font-semibold sm:text-4xl">
          The DIY Kit — $49
        </h1>
        <p className="mt-4 text-lg text-ink/70">
          The data and the template. You do the writing.
        </p>

        <div className="mt-8 overflow-hidden rounded-2xl border border-pine-100 bg-white">
          {[
            ["Comp report for your area", "Auto-generated from current market data for your ZIP"],
            ["Fill-in-the-blank negotiation letter", "The proven structure — you add your numbers"],
            ["Send Playbook", "When to send, how to send, who to send it to"],
          ].map(([name, desc]) => (
            <div key={name} className="border-b border-pine-100 px-5 py-4 last:border-b-0">
              <p className="font-semibold">{name}</p>
              <p className="mt-0.5 text-sm text-ink/60">{desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-5 rounded-xl bg-ink/5 px-5 py-4 text-sm text-ink/70">
          <strong>What&apos;s NOT included</strong> (so there&apos;s no fine print): no custom
          letter written for your property, no human research review, and{" "}
          <strong>no 25% guarantee</strong>. Those come with the full Kit. Delivery is instant.
        </div>

        <DiyForm
          checkId={lead?.id ?? null}
          prefillEmail={lead?.email ?? ""}
          mockMode={useMock.stripe()}
          publishableKey={env.stripePublishableKey()}
        />

        <p className="mt-5 text-center text-xs text-ink/40">
          Upgrade to the full Kit within 7 days and we&apos;ll credit your $49.
        </p>
      </div>
      <Footer />
    </main>
  );
}
