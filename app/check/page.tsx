"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Footer from "@/components/Footer";
import { Eyebrow, FieldLabel, Headline, inputClass } from "@/components/ui";
import { firePixels, track } from "@/lib/analytics-client";

export default function CheckPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [started, setStarted] = useState(false);

  function markStarted() {
    if (!started) {
      setStarted(true);
      track("check_started");
    }
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    const body = {
      zip: String(fd.get("zip") || "").trim(),
      propertyType: String(fd.get("propertyType") || ""),
      currentRent: Number(fd.get("currentRent")),
      proposedRent: Number(fd.get("proposedRent")),
      leaseEnd: String(fd.get("leaseEnd") || ""),
      tenureYears: fd.get("tenureYears") ? Number(fd.get("tenureYears")) : null,
      email: String(fd.get("email") || "").trim(),
      sessionId: sessionStorage.getItem("nmr_session"),
    };
    try {
      const res = await fetch("/api/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong");
      localStorage.setItem("nmr_lead", data.leadId);
      // dedupe companion for the server-side Lead conversion
      firePixels("check_completed", { eventId: `check_completed:${data.leadId}` });
      router.push(`/check/results/${data.leadId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong — try again");
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-col">
      <div className="mx-auto w-full max-w-xl flex-1 px-5 py-14 sm:py-20">
        <Eyebrow>Free · 60 seconds · no card</Eyebrow>
        <Headline as="h1">Rent Increase Reality Check</Headline>
        <p className="mt-3 text-lg text-ink/70">
          See how your proposed increase stacks up against real market data — and how much
          leverage you have to push back.
        </p>

        <form onSubmit={onSubmit} onChange={markStarted} className="mt-10 space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <FieldLabel htmlFor="zip">ZIP code</FieldLabel>
              <input
                id="zip"
                name="zip"
                required
                inputMode="numeric"
                pattern="[0-9]{5}"
                maxLength={5}
                placeholder="98901"
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel htmlFor="propertyType">Property type</FieldLabel>
              <select id="propertyType" name="propertyType" required className={inputClass} defaultValue="apartment">
                <option value="apartment">Apartment building</option>
                <option value="condo">Condo</option>
                <option value="single_family">Single-family home</option>
                <option value="townhome">Townhome</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <FieldLabel htmlFor="currentRent">Current monthly rent</FieldLabel>
              <input
                id="currentRent"
                name="currentRent"
                required
                type="number"
                min={200}
                max={20000}
                placeholder="$2,000"
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel htmlFor="proposedRent">Proposed new rent</FieldLabel>
              <input
                id="proposedRent"
                name="proposedRent"
                required
                type="number"
                min={200}
                max={25000}
                placeholder="$2,270"
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <FieldLabel htmlFor="leaseEnd">Lease end date</FieldLabel>
              <input id="leaseEnd" name="leaseEnd" required type="date" className={inputClass} />
            </div>
            <div>
              <FieldLabel htmlFor="tenureYears">Years at this address</FieldLabel>
              <select id="tenureYears" name="tenureYears" className={inputClass} defaultValue="">
                <option value="">Prefer not to say</option>
                <option value="0">Less than 1</option>
                <option value="1">1–2</option>
                <option value="2">2–3</option>
                <option value="3">3–5</option>
                <option value="5">5+</option>
              </select>
            </div>
          </div>

          <div>
            <FieldLabel htmlFor="email">Email (we&apos;ll show your results instantly)</FieldLabel>
            <input
              id="email"
              name="email"
              required
              type="email"
              placeholder="you@example.com"
              className={inputClass}
            />
          </div>

          {error && (
            <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-pine-700 px-8 py-4 text-lg font-semibold text-white shadow-lg shadow-pine-900/20 transition hover:bg-pine-800 disabled:opacity-60"
          >
            {submitting ? "Crunching market data…" : "Show My Leverage Score"}
          </button>
          <p className="text-center text-xs text-ink/50">
            No spam. We&apos;ll email your results and a few pointers — unsubscribe anytime.
          </p>
        </form>
      </div>
      <Footer />
    </main>
  );
}
