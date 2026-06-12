"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { firePixels } from "@/lib/analytics-client";

export default function OneClickButton(props: {
  endpoint: "/api/upsell" | "/api/radar";
  orderId: string;
  token: string;
  nextUrl: string;
  label: string;
  processingLabel?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function go() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(props.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: props.orderId,
          token: props.token,
          sessionId: sessionStorage.getItem("nmr_session"),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Charge failed");
      const event = props.endpoint === "/api/upsell" ? "upsell1_purchase" : "radar_purchase";
      const prefix = props.endpoint === "/api/upsell" ? "upsell1" : "radar";
      firePixels(event, {
        valueCents: props.endpoint === "/api/upsell" ? 14900 : 6900,
        eventId: `${prefix}:${props.orderId}`,
      });
      router.push(props.nextUrl);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
      setBusy(false);
    }
  }

  return (
    <div>
      <button
        onClick={go}
        disabled={busy}
        className="w-full rounded-full bg-pine-700 px-8 py-4 text-lg font-semibold text-white shadow-lg shadow-pine-900/20 transition hover:bg-pine-800 disabled:opacity-60"
      >
        {busy ? (props.processingLabel ?? "Processing…") : props.label}
      </button>
      {error && <p className="mt-3 text-center text-sm text-red-700">{error}</p>}
    </div>
  );
}
