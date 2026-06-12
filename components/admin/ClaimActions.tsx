"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ClaimActions({ claimId }: { claimId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [denying, setDenying] = useState(false);
  const [note, setNote] = useState("");

  async function resolve(action: "approve" | "deny") {
    if (action === "approve" && !confirm("Approve claim and issue full Stripe refund?")) return;
    setBusy(true);
    setError(null);
    const res = await fetch("/api/admin/claims", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ claimId, action, note }),
    });
    const data = await res.json();
    if (!res.ok) setError(data.error || "failed");
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="mt-3">
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => resolve("approve")}
          disabled={busy}
          className="rounded-full bg-pine-700 px-4 py-1.5 text-xs font-bold text-white disabled:opacity-50"
        >
          Approve + refund
        </button>
        <button
          onClick={() => setDenying(!denying)}
          disabled={busy}
          className="rounded-full border border-red-400 px-4 py-1.5 text-xs font-semibold text-red-700 disabled:opacity-50"
        >
          Deny…
        </button>
      </div>
      {denying && (
        <div className="mt-2">
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            placeholder="Reason (sent verbatim to the customer)"
            className="w-full rounded-xl border border-pine-200 p-3 text-sm"
          />
          <button
            onClick={() => resolve("deny")}
            disabled={busy || note.trim().length < 10}
            className="mt-1 rounded-full bg-red-600 px-4 py-1.5 text-xs font-bold text-white disabled:opacity-50"
          >
            Send denial
          </button>
        </div>
      )}
      {error && <p className="mt-2 text-xs text-red-700">{error}</p>}
    </div>
  );
}
