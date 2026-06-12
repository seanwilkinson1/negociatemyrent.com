"use client";

import { useState } from "react";
import Link from "next/link";
import Footer from "@/components/Footer";
import { Eyebrow, FieldLabel, Headline, inputClass } from "@/components/ui";

export default function GuaranteeClaimPage() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: String(fd.get("email") || "").trim(),
          proposedIncrease: Number(fd.get("proposedIncrease")),
          finalIncrease: Number(fd.get("finalIncrease")),
          evidenceText: String(fd.get("evidenceText") || ""),
          sentLetterConfirmed: fd.get("sentLetterConfirmed") === "on",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not submit your claim");
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit your claim");
      setBusy(false);
    }
  }

  if (done) {
    return (
      <main className="flex min-h-screen flex-col bg-paper">
        <div className="mx-auto w-full max-w-xl flex-1 px-5 py-20 text-center">
          <Headline as="h1">Claim received.</Headline>
          <p className="mt-4 text-lg text-ink/70">
            A human reviews every claim — you&apos;ll hear from us within 3 business days. We
            just sent a confirmation to your email.
          </p>
        </div>
        <Footer />
      </main>
    );
  }

  return (
    <main className="flex min-h-screen flex-col bg-paper">
      <div className="mx-auto w-full max-w-xl flex-1 px-5 py-14">
        <Eyebrow>The 25% Guarantee</Eyebrow>
        <Headline as="h1">File a guarantee claim</Headline>
        <p className="mt-3 text-ink/70">
          If your landlord didn&apos;t reduce the proposed increase by at least 25%, you get a
          full refund. Tell us what happened —{" "}
          <Link href="/guarantee-terms" className="underline underline-offset-2">
            full terms here
          </Link>
          .
        </p>

        <form onSubmit={onSubmit} className="mt-8 space-y-5">
          <div>
            <FieldLabel htmlFor="email">Email used at checkout</FieldLabel>
            <input id="email" name="email" type="email" required className={inputClass} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <FieldLabel htmlFor="proposedIncrease">
                Original proposed increase ($/mo)
              </FieldLabel>
              <input id="proposedIncrease" name="proposedIncrease" type="number" required min={0} placeholder="270" className={inputClass} />
            </div>
            <div>
              <FieldLabel htmlFor="finalIncrease">Final increase offered ($/mo)</FieldLabel>
              <input id="finalIncrease" name="finalIncrease" type="number" required min={0} placeholder="250" className={inputClass} />
            </div>
          </div>

          <div>
            <FieldLabel htmlFor="evidenceText">
              Paste your landlord&apos;s final written offer (email text or summary)
            </FieldLabel>
            <textarea
              id="evidenceText"
              name="evidenceText"
              rows={6}
              required
              className={inputClass}
              placeholder="Paste the final offer email here. If it's a letter or screenshot, paste what it says — we may follow up to see the original."
            />
          </div>

          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" name="sentLetterConfirmed" required className="mt-0.5 h-5 w-5 accent-pine-700" />
            <span>
              I confirm I sent the negotiation letter to my landlord/property manager
              substantially as delivered.
            </span>
          </label>

          {error && <p className="rounded-xl bg-clay-50 px-4 py-3 text-sm text-clay-700">{error}</p>}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded bg-pine-700 px-8 py-4 text-lg font-semibold text-white shadow-lg transition-colors hover:bg-pine-800 disabled:opacity-60"
          >
            {busy ? "Submitting…" : "Submit My Claim"}
          </button>
        </form>
      </div>
      <Footer />
    </main>
  );
}
