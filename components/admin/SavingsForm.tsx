"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { inputClass } from "@/components/ui";

export default function SavingsForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/admin/claims", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: fd.get("orderId") || null,
        monthlySavings: Number(fd.get("monthlySavings")),
        verified: fd.get("verified") === "on",
      }),
    });
    const data = await res.json();
    setMsg(res.ok ? "Recorded ✓" : data.error || "failed");
    if (res.ok) (e.target as HTMLFormElement).reset();
    setBusy(false);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="mt-3 flex flex-wrap items-center gap-3">
      <input name="orderId" placeholder="Order ID (optional)" className={`${inputClass} !w-64`} />
      <input
        name="monthlySavings"
        type="number"
        required
        min={1}
        placeholder="$ saved per month"
        className={`${inputClass} !w-44`}
      />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="verified" defaultChecked className="h-4 w-4 accent-pine-700" />
        verified (written offer seen)
      </label>
      <button
        type="submit"
        disabled={busy}
        className="rounded-full bg-pine-700 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
      >
        {busy ? "Saving…" : "Record"}
      </button>
      {msg && <span className="text-sm text-ink/60">{msg}</span>}
    </form>
  );
}
