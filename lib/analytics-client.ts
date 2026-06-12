"use client";

import type { EventName } from "@/lib/types";

/** Fire the mapped pixel event (Meta/TikTok/GA4/Ads) for an internal event. */
export function firePixels(
  name: string,
  opts: { valueCents?: number; eventId?: string } = {}
): void {
  try {
    window.__nmrPixels?.fire(name, opts);
  } catch {
    /* never break the page */
  }
}

function readAttrCookie(): Record<string, unknown> | null {
  try {
    const m = document.cookie.match(/(?:^|; )nmr_attr=([^;]*)/);
    return m ? JSON.parse(decodeURIComponent(m[1])) : null;
  } catch {
    return null;
  }
}

/** Fire-and-forget funnel event from the browser. */
export function track(name: EventName, payload: Record<string, unknown> = {}): void {
  try {
    firePixels(name);
    const attribution = readAttrCookie();
    if (attribution) payload = { ...payload, attribution };
    let sessionId = sessionStorage.getItem("nmr_session");
    if (!sessionId) {
      sessionId = crypto.randomUUID();
      sessionStorage.setItem("nmr_session", sessionId);
    }
    const leadId = localStorage.getItem("nmr_lead") || null;
    const body = JSON.stringify({ name, payload, sessionId, leadId });
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/events", new Blob([body], { type: "application/json" }));
    } else {
      fetch("/api/events", { method: "POST", body, keepalive: true });
    }
  } catch {
    // never let analytics break the page
  }
}
