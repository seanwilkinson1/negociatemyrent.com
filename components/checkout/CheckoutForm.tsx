"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import Link from "next/link";
import { FieldLabel, inputClass } from "@/components/ui";

const STACK: { label: string; sublabel: string; value: number }[] = [
  {
    label: "A negotiation letter written for your exact unit, your exact manager",
    sublabel: "In your voice, from our data.",
    value: 500,
  },
  {
    label: "Market Leverage Report",
    sublabel: "Every comp, every active concession, days-on-market — the file your manager hopes you never see.",
    value: 200,
  },
  {
    label: "The Vacancy Math",
    sublabel: "What losing you actually costs them, in dollars.",
    value: 100,
  },
  {
    label: "Send Playbook",
    sublabel: "Who to send it to, when, and how to follow up.",
    value: 50,
  },
];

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
      if (!res.ok) throw new Error(data.error || "Payment setup hit a snag — try again");
      if (data.mock) {
        router.push(data.next);
        return;
      }
      setClientSecret(data.clientSecret);
      setPiId(data.paymentIntentId);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went sideways — try again");
    } finally {
      setBusy(false);
    }
  }

  const emailValid = /.+@.+\..+/.test(email);

  return (
    <div>
      <p className="figure mb-3 text-xs font-semibold tracking-[0.22em] text-pine-600 uppercase">
        Secure checkout
      </p>
      <h1 className="font-display text-3xl font-medium sm:text-4xl">
        The Renewal Counter-Offer Kit
      </h1>
      {props.increaseAmount != null && (
        <p className="mt-2 text-ink/60">
          Built against your{" "}
          <span className="figure font-semibold text-clay-600">
            ${Math.round(props.increaseAmount)}/mo
          </span>{" "}
          proposed increase.
        </p>
      )}

      {/* Order summary — ledger */}
      <div className="mt-8 rounded border border-ink/15 bg-white">
        {STACK.map((item) => (
          <div key={item.label} className="ledger-row flex items-baseline justify-between gap-4 px-5 py-3.5">
            <div>
              <p className="text-[15px] leading-snug">{item.label}</p>
              <p className="mt-0.5 text-xs leading-snug text-ink/50">{item.sublabel}</p>
            </div>
            <p className="figure shrink-0 text-sm text-ink/40 line-through">${item.value}</p>
          </div>
        ))}
        {props.upgradeCredit > 0 && (
          <div className="ledger-row flex items-baseline justify-between bg-pine-50 px-5 py-3.5">
            <p className="text-[15px] font-semibold text-pine-700">DIY Kit credit applied</p>
            <p className="figure font-semibold text-pine-700">−${props.upgradeCredit / 100}</p>
          </div>
        )}
        <div className="ledger-total flex items-baseline justify-between bg-paper-dark px-5 py-4">
          <p className="font-display text-lg font-medium">Today</p>
          <p className="figure text-2xl font-bold text-pine-700">${(total / 100).toFixed(0)}</p>
        </div>
      </div>

      {/* Guarantee — verbatim */}
      <div className="mt-5 rounded border-2 border-pine-700 bg-pine-50 px-5 py-4 text-sm leading-relaxed">
        <strong>If this letter doesn&apos;t cut your proposed increase by at least 25%, you pay
        nothing.</strong>{" "}
        Forward us their final written offer within 45 days. We refund in full. We can make that
        promise because we know how these numbers get set — and how much room is in them.{" "}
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
        className={`mt-5 flex cursor-pointer items-start gap-3 rounded border-2 border-dashed p-5 transition-colors ${
          bump ? "border-pine-700 bg-pine-50" : "border-ink/25 bg-paper-dark"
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
            Add the Landlord Response Scripts — <span className="figure text-pine-700">$39</span>
          </span>
          <span className="mt-1 block text-sm leading-relaxed text-ink/70">
            There are five ways managers respond: the corporate deflection, the stall, the
            lowball counter, the fee swap, and the hard no. We&apos;ve used all five. Get the
            word-for-word reply to each.
          </span>
        </span>
      </label>

      {error && <p className="mt-4 rounded bg-clay-50 px-4 py-3 text-sm text-clay-700">{error}</p>}

      {/* Payment */}
      {!clientSecret && (
        <button
          onClick={createIntentOrPay}
          disabled={busy || !emailValid}
          className="mt-6 w-full rounded bg-pine-700 px-8 py-4 text-lg font-semibold text-white transition-colors hover:bg-pine-800 disabled:opacity-50"
        >
          {busy
            ? "Preparing…"
            : props.mockMode
              ? `Pay $${(total / 100).toFixed(0)} (test mode)`
              : "Continue to payment"}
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
        Payments secured by Stripe. Your card is saved for optional one-click add-ons — you can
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
    <div className="mt-6 rounded border border-ink/15 bg-white p-5">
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
      setError(err.message ?? "Payment didn't go through");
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
        className="mt-5 w-full rounded bg-pine-700 px-8 py-4 text-lg font-semibold text-white transition-colors hover:bg-pine-800 disabled:opacity-50"
      >
        {busy ? "Processing…" : `Pay $${(total / 100).toFixed(0)}`}
      </button>
      {error && <p className="mt-3 text-sm text-clay-700">{error}</p>}
    </div>
  );
}
