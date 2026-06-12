"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { FieldLabel, inputClass } from "@/components/ui";

export default function DiyForm(props: {
  checkId: string | null;
  prefillEmail: string;
  mockMode: boolean;
  publishableKey: string | null;
}) {
  const router = useRouter();
  const [email, setEmail] = useState(props.prefillEmail);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [clientSecret, setClientSecret] = useState<string | null>(null);

  async function start() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product: "diy",
          checkId: props.checkId,
          email,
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
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  const emailValid = /.+@.+\..+/.test(email);

  return (
    <div className="mt-6">
      <FieldLabel htmlFor="diy-email">Email for instant delivery</FieldLabel>
      <input
        id="diy-email"
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@example.com"
        className={inputClass}
        disabled={!!clientSecret}
      />
      {error && <p className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {!clientSecret && (
        <button
          onClick={start}
          disabled={busy || !emailValid}
          className="mt-5 w-full rounded-full bg-pine-700 px-8 py-4 text-lg font-semibold text-white shadow-lg shadow-pine-900/20 transition hover:bg-pine-800 disabled:opacity-50"
        >
          {busy ? "Preparing…" : props.mockMode ? "Get the DIY Kit — $49 (test mode)" : "Continue to Payment"}
        </button>
      )}

      {clientSecret && props.publishableKey && (
        <div className="mt-5 rounded-2xl border border-pine-100 bg-white p-5">
          <Elements stripe={loadStripe(props.publishableKey)} options={{ clientSecret }}>
            <DiyPayInner />
          </Elements>
        </div>
      )}
    </div>
  );
}

function DiyPayInner() {
  const stripe = useStripe();
  const elements = useElements();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pay() {
    if (!stripe || !elements) return;
    setBusy(true);
    const { error: err } = await stripe.confirmPayment({
      elements,
      confirmParams: { return_url: `${window.location.origin}/diy/complete` },
    });
    if (err) {
      setError(err.message ?? "Payment failed");
      setBusy(false);
    }
  }

  return (
    <div>
      <PaymentElement />
      <button
        onClick={pay}
        disabled={busy || !stripe}
        className="mt-5 w-full rounded-full bg-pine-700 px-8 py-4 text-lg font-semibold text-white transition hover:bg-pine-800 disabled:opacity-50"
      >
        {busy ? "Processing…" : "Pay $49"}
      </button>
      {error && <p className="mt-3 text-sm text-red-700">{error}</p>}
    </div>
  );
}
