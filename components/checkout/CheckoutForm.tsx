"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import Link from "next/link";
import { FieldLabel, inputClass } from "@/components/ui";

const STACK = [
  ["Custom negotiation letter for your exact property", 500],
  ["Market Leverage Report — named comps + concessions", 200],
  ["Vacancy Math Breakdown", 100],
  ["Send Playbook", 50],
] as const;

export default function CheckoutForm(props: {
  checkId: string | null;
  prefillEmail: string;
  increaseAmount: number | null;
  mockMode: boolean;
  publishableKey: string | null;
  upgradeFrom: string | null;
  upgradeCredit: number; // cents
}) {
  const router = useRouter();
  const [email, setEmail] = useState(props.prefillEmail);
  const [bump, setBump] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [piId, setPiId] = useState<string | null>(null);

  const kitPrice = 14900 - props.upgradeCredit;
  const total = kitPrice + (bump ? 3900 : 0);

  async function createIntentOrPay() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product: "kit",
          checkId: props.checkId,
          email,
          bump,
          upgradeFrom: props.upgradeFrom,
          sessionId: sessionStorage.getItem("nmr_session"),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Payment setup failed");
      if (data.mock) {
        router.push(data.next);
        return;
      }
      setClientSecret(data.clientSecret);
      setPiId(data.paymentIntentId);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  const emailValid = /.+@.+\..+/.test(email);

  return (
    <div>
      <p className="mb-3 text-sm font-semibold tracking-[0.18em] text-pine-600 uppercase">
        Secure checkout
      </p>
      <h1 className="font-display text-3xl font-semibold sm:text-4xl">
        The Renewal Counter-Offer Kit
      </h1>
      {props.increaseAmount != null && (
        <p className="mt-2 text-ink/60">
          Built to fight your <strong>${Math.round(props.increaseAmount)}/mo</strong> proposed
          increase.
        </p>
      )}

      {/* Order summary */}
      <div className="mt-8 overflow-hidden rounded-2xl border border-pine-100 bg-white">
        {STACK.map(([name, value]) => (
          <div key={name} className="flex items-center justify-between gap-3 border-b border-pine-100 px-5 py-3.5">
            <p className="text-sm">{name}</p>
            <p className="shrink-0 text-sm text-ink/40 line-through">${value}</p>
          </div>
        ))}
        {props.upgradeCredit > 0 && (
          <div className="flex items-center justify-between border-b border-pine-100 bg-pine-50 px-5 py-3.5">
            <p className="text-sm font-semibold text-pine-700">DIY Kit credit applied</p>
            <p className="text-sm font-semibold text-pine-700">−${props.upgradeCredit / 100}</p>
          </div>
        )}
        <div className="flex items-center justify-between bg-pine-950 px-5 py-4 text-white">
          <p className="font-semibold">Today</p>
          <p className="font-display text-2xl font-semibold text-cash-400">
            ${(total / 100).toFixed(0)}
          </p>
        </div>
      </div>

      {/* Guarantee restated */}
      <div className="mt-5 rounded-xl border-2 border-pine-700 bg-pine-50 px-5 py-4 text-sm">
        <strong className="text-pine-800">The 25% Guarantee:</strong> if your landlord
        doesn&apos;t reduce the proposed increase by at least 25%, we refund every penny. Forward
        us their final written offer within 45 days.{" "}
        <Link href="/guarantee-terms" className="underline">Terms</Link>
      </div>

      <div className="mt-6">
        <FieldLabel htmlFor="email">Email for your kit</FieldLabel>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className={inputClass}
          disabled={!!clientSecret}
        />
      </div>

      {/* ORDER BUMP */}
      <label
        className={`mt-5 flex cursor-pointer items-start gap-3 rounded-2xl border-2 border-dashed p-5 transition ${
          bump ? "border-pine-600 bg-pine-50" : "border-cash-400 bg-cash-300/10"
        }`}
      >
        <input
          type="checkbox"
          checked={bump}
          onChange={(e) => {
            setBump(e.target.checked);
            setClientSecret(null); // price changed — re-prepare payment
          }}
          className="mt-1 h-5 w-5 accent-pine-700"
        />
        <span>
          <span className="font-semibold">
            Add Landlord Response Scripts <span className="text-pine-700">+$39</span>
          </span>
          <span className="mt-1 block text-sm text-ink/70">
            Word-for-word replies for the 5 ways managers respond: &quot;corporate sets the
            rates,&quot; the stall, the lowball counter, the fee-swap, and the hard no.
          </span>
        </span>
      </label>

      {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {/* Payment */}
      {!clientSecret && (
        <button
          onClick={createIntentOrPay}
          disabled={busy || !emailValid}
          className="mt-6 w-full rounded-full bg-pine-700 px-8 py-4 text-lg font-semibold text-white shadow-lg shadow-pine-900/20 transition hover:bg-pine-800 disabled:opacity-50"
        >
          {busy
            ? "Preparing…"
            : props.mockMode
              ? `Pay $${(total / 100).toFixed(0)} (test mode)`
              : "Continue to Payment"}
        </button>
      )}

      {clientSecret && props.publishableKey && (
        <StripePayment
          publishableKey={props.publishableKey}
          clientSecret={clientSecret}
          paymentIntentId={piId!}
          total={total}
        />
      )}

      <p className="mt-4 text-center text-xs text-ink/40">
        Payments secured by Stripe · Your card is saved for optional one-click add-ons — you can
        decline them all.
      </p>
    </div>
  );
}

function StripePayment(props: {
  publishableKey: string;
  clientSecret: string;
  paymentIntentId: string;
  total: number;
}) {
  const stripePromise = loadStripe(props.publishableKey);
  return (
    <div className="mt-6 rounded-2xl border border-pine-100 bg-white p-5">
      <Elements stripe={stripePromise} options={{ clientSecret: props.clientSecret }}>
        <PayInner total={props.total} />
      </Elements>
    </div>
  );
}

function PayInner({ total }: { total: number }) {
  const stripe = useStripe();
  const elements = useElements();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pay() {
    if (!stripe || !elements) return;
    setBusy(true);
    setError(null);
    const { error: err } = await stripe.confirmPayment({
      elements,
      confirmParams: { return_url: `${window.location.origin}/upgrade` },
    });
    if (err) {
      setError(err.message ?? "Payment failed");
      setBusy(false);
    }
    // purchase events are logged server-side on fulfillment — no client event
  }

  return (
    <div>
      <PaymentElement />
      <button
        onClick={pay}
        disabled={busy || !stripe}
        className="mt-5 w-full rounded-full bg-pine-700 px-8 py-4 text-lg font-semibold text-white transition hover:bg-pine-800 disabled:opacity-50"
      >
        {busy ? "Processing…" : `Pay $${(total / 100).toFixed(0)}`}
      </button>
      {error && <p className="mt-3 text-sm text-red-700">{error}</p>}
    </div>
  );
}
