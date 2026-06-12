import ResolvePayment from "@/components/checkout/ResolvePayment";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

/** Stripe redirect target for real-mode DIY purchases. */
export default async function DiyCompletePage({
  searchParams,
}: {
  searchParams: Promise<{ payment_intent?: string }>;
}) {
  const { payment_intent } = await searchParams;
  if (!payment_intent) notFound();
  return <ResolvePayment paymentIntentId={payment_intent} />;
}
