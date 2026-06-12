"use client";

import { useEffect } from "react";
import { firePixels } from "@/lib/analytics-client";

/**
 * Client-side dedupe companion for a server-fired purchase conversion.
 * Shares the server's deterministic event_id (purchase:<orderId>) so Meta/
 * TikTok dedupe the pair. Fires once per order per browser (localStorage).
 */
export default function PurchasePixel({
  orderId,
  valueCents,
  event,
}: {
  orderId: string;
  valueCents: number;
  event: "purchase_kit" | "purchase_diy";
}) {
  useEffect(() => {
    const key = `nmr_pp_${orderId}`;
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, "1");
    // tracking scripts may still be loading — retry briefly
    let tries = 0;
    const t = setInterval(() => {
      tries++;
      if (window.__nmrPixels || tries > 20) {
        clearInterval(t);
        firePixels(event, { valueCents, eventId: `purchase:${orderId}` });
      }
    }, 250);
    return () => clearInterval(t);
  }, [orderId, valueCents, event]);
  return null;
}
