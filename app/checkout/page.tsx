import Footer from "@/components/Footer";
import TrackView from "@/components/TrackView";
import CheckoutForm from "@/components/checkout/CheckoutForm";
import ExitIntent from "@/components/checkout/ExitIntent";
import { getLead, getOrder } from "@/lib/db";
import { diyUpgradeCreditCents } from "@/lib/orders";
import { env } from "@/lib/env";
import { useMock } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ checkId?: string; upgradeFrom?: string }>;
}) {
  const { checkId, upgradeFrom } = await searchParams;
  const lead = checkId ? await getLead(checkId) : null;

  // DIY → Kit upgrade path ($49 credit inside 7 days)
  let upgradeCredit = 0;
  let upgradeEmail: string | null = null;
  if (upgradeFrom) {
    const diyOrder = await getOrder(upgradeFrom);
    upgradeCredit = diyUpgradeCreditCents(diyOrder);
    if (upgradeCredit > 0) upgradeEmail = diyOrder!.email;
  }

  return (
    <main className="flex min-h-screen flex-col bg-cream">
      <TrackView event="checkout_view" />
      <ExitIntent checkId={lead?.id ?? null} />
      <div className="mx-auto w-full max-w-xl flex-1 px-5 py-12 sm:py-16">
        <CheckoutForm
          checkId={lead?.id ?? null}
          prefillEmail={upgradeEmail ?? lead?.email ?? ""}
          increaseAmount={lead ? lead.proposed_rent - lead.current_rent : null}
          mockMode={useMock.stripe()}
          publishableKey={env.stripePublishableKey()}
          upgradeFrom={upgradeCredit > 0 ? upgradeFrom! : null}
          upgradeCredit={upgradeCredit}
        />
      </div>
      <Footer />
    </main>
  );
}
