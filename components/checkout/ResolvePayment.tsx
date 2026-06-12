"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

/**
 * Lands here after a real-mode Stripe redirect (?payment_intent=pi_…).
 * Verifies the payment server-side, fulfills idempotently, then continues
 * the funnel.
 */
export default function ResolvePayment({ paymentIntentId }: { paymentIntentId: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    (async () => {
      try {
        const res = await fetch("/api/checkout/resolve", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ paymentIntentId }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not confirm payment");
        router.replace(data.next);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not confirm payment");
      }
    })();
  }, [paymentIntentId, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-cream px-5">
      <div className="text-center">
        {error ? (
          <>
            <p className="font-display text-2xl font-semibold text-red-700">Hmm.</p>
            <p className="mt-2 text-ink/70">{error}</p>
            <p className="mt-2 text-sm text-ink/50">
              If you were charged, email support@negotiatemyrent.com and we&apos;ll sort it out
              immediately.
            </p>
          </>
        ) : (
          <>
            <p className="font-display text-2xl font-semibold">Confirming your payment…</p>
            <p className="mt-2 text-ink/60">One moment.</p>
          </>
        )}
      </div>
    </div>
  );
}
