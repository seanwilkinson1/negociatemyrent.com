"use client";

import { useEffect } from "react";
import {
  ATTR_COOKIE,
  ATTR_COOKIE_DAYS,
  SESSION_COOKIE,
  parseAttrCookie,
  touchFromUrl,
  type AttributionData,
} from "@/lib/tracking/attribution";

function readCookie(name: string): string | null {
  const m = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return m ? m[1] : null;
}

function writeCookie(name: string, value: string, days: number) {
  document.cookie = `${name}=${value}; path=/; max-age=${days * 86400}; samesite=lax`;
}

/**
 * Sits in the root layout. On every page load:
 *  - captures UTM/click-ID touches into the nmr_attr cookie
 *    (first-touch preserved forever, last-touch updated per tagged visit)
 *  - mirrors the session id into a cookie so server routes can read it
 */
export default function AttributionCapture() {
  useEffect(() => {
    try {
      // session unification: same id in sessionStorage (existing events
      // system) and a cookie (so API routes see it)
      let sessionId = sessionStorage.getItem("nmr_session");
      if (!sessionId) {
        sessionId = crypto.randomUUID();
        sessionStorage.setItem("nmr_session", sessionId);
      }
      writeCookie(SESSION_COOKIE, sessionId, 1);

      const touch = touchFromUrl(new URL(window.location.href), document.referrer);
      const existing = parseAttrCookie(readCookie(ATTR_COOKIE)) ?? ({} as AttributionData);

      let changed = false;
      if (touch) {
        if (!existing.first) {
          existing.first = touch;
          changed = true;
        }
        existing.last = touch;
        changed = true;
      } else if (!existing.first && document.referrer && !document.referrer.includes(window.location.host)) {
        // untagged but externally referred first visit — record organic first touch
        existing.first = {
          referrer: document.referrer.slice(0, 300),
          landing_path: window.location.pathname,
          at: new Date().toISOString(),
        };
        changed = true;
      }
      if (changed) {
        writeCookie(ATTR_COOKIE, encodeURIComponent(JSON.stringify(existing)), ATTR_COOKIE_DAYS);
      }
    } catch {
      // attribution must never break a page
    }
  }, []);

  return null;
}
