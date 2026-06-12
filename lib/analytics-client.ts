"use client";

import type { EventName } from "@/lib/types";

/** Fire-and-forget funnel event from the browser. */
export function track(name: EventName, payload: Record<string, unknown> = {}): void {
  try {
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
