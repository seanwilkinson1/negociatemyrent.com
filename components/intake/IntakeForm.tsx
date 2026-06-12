"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FieldLabel, inputClass } from "@/components/ui";

export default function IntakeForm(props: {
  orderId: string;
  token: string;
  defaults: { zip: string; current_rent: number | ""; proposed_rent: number | "" };
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    fd.set("orderId", props.orderId);
    fd.set("token", props.token);
    try {
      const res = await fetch("/api/intake", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not submit — try again");
      router.refresh();
      window.scrollTo({ top: 0 });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit — try again");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-8 space-y-5">
      <div>
        <FieldLabel htmlFor="full_name">Full name (as it appears on your lease)</FieldLabel>
        <input id="full_name" name="full_name" required className={inputClass} placeholder="Jordan Avery" />
      </div>

      <div>
        <FieldLabel htmlFor="property_name">Property / building name (if any)</FieldLabel>
        <input id="property_name" name="property_name" className={inputClass} placeholder="Summit Ridge Apartments" />
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-2">
          <FieldLabel htmlFor="street_address">Street address</FieldLabel>
          <input id="street_address" name="street_address" required className={inputClass} placeholder="1240 Maple Ave" />
        </div>
        <div>
          <FieldLabel htmlFor="unit">Unit</FieldLabel>
          <input id="unit" name="unit" className={inputClass} placeholder="B204" />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div>
          <FieldLabel htmlFor="city">City</FieldLabel>
          <input id="city" name="city" required className={inputClass} />
        </div>
        <div>
          <FieldLabel htmlFor="state">State</FieldLabel>
          <input id="state" name="state" required maxLength={2} className={inputClass} placeholder="WA" />
        </div>
        <div>
          <FieldLabel htmlFor="zip">ZIP</FieldLabel>
          <input id="zip" name="zip" required pattern="[0-9]{5}" maxLength={5} defaultValue={props.defaults.zip} className={inputClass} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <FieldLabel htmlFor="bedrooms">Bedrooms</FieldLabel>
          <select id="bedrooms" name="bedrooms" required className={inputClass} defaultValue="2">
            {[0, 1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>{n === 0 ? "Studio" : n}</option>
            ))}
          </select>
        </div>
        <div>
          <FieldLabel htmlFor="bathrooms">Bathrooms</FieldLabel>
          <select id="bathrooms" name="bathrooms" required className={inputClass} defaultValue="1">
            {[1, 1.5, 2, 2.5, 3].map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <FieldLabel htmlFor="landlord_type">Who manages your building?</FieldLabel>
        <select id="landlord_type" name="landlord_type" required className={inputClass} defaultValue="large_pm">
          <option value="large_pm">Large property management company</option>
          <option value="small_landlord">Small local landlord / management</option>
          <option value="individual_owner">Individual owner</option>
        </select>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <FieldLabel htmlFor="manager_name">Manager name (if known)</FieldLabel>
          <input id="manager_name" name="manager_name" className={inputClass} />
        </div>
        <div>
          <FieldLabel htmlFor="manager_email">Manager email (if known)</FieldLabel>
          <input id="manager_email" name="manager_email" type="email" className={inputClass} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <FieldLabel htmlFor="current_rent">Current monthly rent</FieldLabel>
          <input id="current_rent" name="current_rent" required type="number" min={200} defaultValue={props.defaults.current_rent} className={inputClass} />
        </div>
        <div>
          <FieldLabel htmlFor="proposed_rent">Proposed new rent</FieldLabel>
          <input id="proposed_rent" name="proposed_rent" required type="number" min={200} defaultValue={props.defaults.proposed_rent} className={inputClass} />
        </div>
      </div>

      <div>
        <FieldLabel htmlFor="fee_changes">Any proposed fee changes? (parking, pets, utilities…)</FieldLabel>
        <input id="fee_changes" name="fee_changes" className={inputClass} placeholder="e.g., parking going from $50 to $75/mo" />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <FieldLabel htmlFor="lease_start">When did you move in?</FieldLabel>
          <input id="lease_start" name="lease_start" required type="date" className={inputClass} />
        </div>
        <div>
          <FieldLabel htmlFor="renewal_deadline">Renewal decision deadline</FieldLabel>
          <input id="renewal_deadline" name="renewal_deadline" required type="date" className={inputClass} />
        </div>
      </div>

      <div>
        <FieldLabel htmlFor="payment_history">Payment history</FieldLabel>
        <select id="payment_history" name="payment_history" required className={inputClass} defaultValue="never_late">
          <option value="never_late">Never late</option>
          <option value="occasionally_late">Occasionally late</option>
        </select>
      </div>

      <div>
        <FieldLabel htmlFor="tenant_strengths">
          What makes you a tenant worth keeping? (quiet, long-term, maintain the unit…)
        </FieldLabel>
        <textarea
          id="tenant_strengths"
          name="tenant_strengths"
          rows={3}
          className={inputClass}
          placeholder="3 years here, never a noise complaint, I handle small repairs myself…"
        />
      </div>

      <div>
        <FieldLabel htmlFor="renewal_letter">Upload your renewal letter (optional, image or PDF)</FieldLabel>
        <input
          id="renewal_letter"
          name="renewal_letter"
          type="file"
          accept="image/*,.pdf"
          className="w-full rounded-xl border border-dashed border-pine-300 bg-white px-4 py-3 text-sm file:mr-3 file:rounded file:border-0 file:bg-pine-100 file:px-4 file:py-1.5 file:font-medium file:text-pine-800"
        />
      </div>

      <div>
        <FieldLabel htmlFor="tone">Letter tone</FieldLabel>
        <select id="tone" name="tone" required className={inputClass} defaultValue="professional">
          <option value="professional">Professional — reads like it came from a colleague</option>
          <option value="firm">Firm — numbers forward, no cushioning</option>
          <option value="friendly">Friendly — keeps the relationship front and center</option>
        </select>
      </div>

      {error && <p className="rounded-xl bg-clay-50 px-4 py-3 text-sm text-clay-700">{error}</p>}

      <button
        type="submit"
        disabled={busy}
        className="w-full rounded bg-pine-700 px-8 py-4 text-lg font-semibold text-white transition-colors hover:bg-pine-800 disabled:opacity-60"
      >
        {busy ? "Pulling your submarket data…" : "Start my 24-hour clock"}
      </button>
    </form>
  );
}
