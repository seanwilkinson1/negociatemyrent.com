import { notFound } from "next/navigation";
import Footer from "@/components/Footer";
import IntakeForm from "@/components/intake/IntakeForm";
import { getKitRequestByOrder, getLead, getOrder } from "@/lib/db";
import { verifySignedId } from "@/lib/signed-links";
import { SLA_HOURS } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function WelcomePage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string; t?: string }>;
}) {
  const { order: orderId, t } = await searchParams;
  if (!orderId || !verifySignedId(orderId, "order", t)) notFound();
  const order = await getOrder(orderId);
  if (!order) notFound();

  const existingKit = await getKitRequestByOrder(order.id);
  const lead = order.lead_id ? await getLead(order.lead_id) : null;

  // Already submitted — show the SLA countdown state instead of the form.
  if (existingKit && existingKit.intake) {
    const deadline = new Date(
      existingKit.sla_deadline ??
        new Date(existingKit.created_at).getTime() + SLA_HOURS * 3600 * 1000
    );
    return (
      <main className="flex min-h-screen flex-col bg-paper">
        <div className="mx-auto w-full max-w-xl flex-1 px-5 py-16 text-center">
          <p className="text-sm font-semibold tracking-[0.18em] text-pine-600 uppercase">
            We&apos;re on it
          </p>
          <h1 className="mt-3 font-display text-3xl font-semibold sm:text-4xl">
            Your kit is being built.
          </h1>
          <div className="mt-8 rounded-2xl border-2 border-pine-700 bg-white p-7">
            <p className="text-ink/70">Your kit arrives by</p>
            <p className="mt-2 font-display text-3xl font-semibold text-pine-700">
              {deadline.toLocaleString("en-US", {
                weekday: "long",
                hour: "numeric",
                minute: "2-digit",
              })}
            </p>
            <p className="mt-3 text-sm text-ink/50">
              {existingKit.status === "delivered"
                ? "Delivered. The link is in your email."
                : "We'll email you the moment it's ready. A human reviews every kit before it ships."}
            </p>
          </div>
        </div>
        <Footer />
      </main>
    );
  }

  return (
    <main className="flex min-h-screen flex-col bg-paper">
      <div className="mx-auto w-full max-w-xl flex-1 px-5 py-12 sm:py-16">
        <p className="text-sm font-semibold tracking-[0.18em] text-pine-600 uppercase">
          Order confirmed
        </p>
        <h1 className="mt-3 font-display text-3xl leading-tight font-semibold sm:text-4xl">
          Last step: tell us about your place.
        </h1>
        <p className="mt-3 text-lg text-ink/70">
          This is what makes your letter read like it was written by someone who knows the building — because it will be. Three minutes, and your 24-hour clock starts when you submit.
        </p>

        <div className="mt-4 rounded-xl bg-pine-50 px-4 py-3 text-sm text-pine-800">
          You bought: <strong>Renewal Counter-Offer Kit</strong>
          {order.bump_purchased && <> + Landlord Response Scripts</>}
          {order.upsell1 && <> + We Handle the Back-and-Forth</>}
          {order.radar_sub_id && <> + Renewal Radar</>}
        </div>

        <IntakeForm
          orderId={order.id}
          token={t!}
          defaults={{
            zip: lead?.zip ?? "",
            current_rent: lead?.current_rent ?? ("" as unknown as number),
            proposed_rent: lead?.proposed_rent ?? ("" as unknown as number),
          }}
        />
      </div>
      <Footer />
    </main>
  );
}
