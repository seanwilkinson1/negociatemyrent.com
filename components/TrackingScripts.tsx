"use client";

import { useEffect } from "react";

/**
 * Loads Meta Pixel, TikTok Pixel, and gtag (GA4 + Google Ads) based on
 * admin-managed settings (fetched from /api/tracking-config — no secrets,
 * no env vars, no deploys to change IDs). Exposes window.__nmrPixels.fire()
 * for the event bridge in lib/analytics-client.
 *
 * Everything no-ops when settings are empty or the kill switch is off.
 */

interface PixelConfig {
  enabled: boolean;
  metaPixelId: string | null;
  tiktokPixelId: string | null;
  ga4MeasurementId: string | null;
  googleAdsConversionId: string | null;
  googleAdsLabels: Record<string, string>;
}

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    ttq?: { track: (...args: unknown[]) => void; page: () => void; load: (id: string) => void };
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
    __nmrPixels?: { fire: (name: string, opts?: { valueCents?: number; eventId?: string }) => void };
    __nmrPixelConfig?: PixelConfig;
  }
}

// internal event → per-platform client event
const MAP: Record<string, { meta?: string; metaCustom?: boolean; tiktok?: string; ga4?: string }> = {
  landing_view: {}, // page views handled by base snippets
  city_page_view: {},
  check_started: { meta: "StartCheck", metaCustom: true, tiktok: "StartCheck", ga4: "begin_check" },
  check_completed: { meta: "Lead", tiktok: "SubmitForm", ga4: "generate_lead" },
  checkout_view: { meta: "InitiateCheckout", tiktok: "InitiateCheckout", ga4: "begin_checkout" },
  purchase_kit: { meta: "Purchase", tiktok: "CompletePayment", ga4: "purchase" },
  purchase_diy: { meta: "Purchase", tiktok: "CompletePayment", ga4: "purchase" },
  upsell1_purchase: { meta: "Purchase", tiktok: "CompletePayment", ga4: "purchase" },
  radar_purchase: { meta: "Purchase", tiktok: "CompletePayment", ga4: "purchase" },
};

function inject(src: string, inline?: string) {
  if (inline) {
    const s = document.createElement("script");
    s.innerHTML = inline;
    document.head.appendChild(s);
  } else {
    const s = document.createElement("script");
    s.src = src;
    s.async = true;
    document.head.appendChild(s);
  }
}

function setupPixels(cfg: PixelConfig) {
  if (!cfg.enabled) return;

  if (cfg.metaPixelId && !window.fbq) {
    inject("", `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${cfg.metaPixelId}');fbq('track','PageView');`);
  }

  if (cfg.tiktokPixelId && !window.ttq) {
    inject("", `!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e},ttq.load=function(e,n){var i="https://analytics.tiktok.com/i18n/pixel/events.js";ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=i,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};var o=document.createElement("script");o.type="text/javascript",o.async=!0,o.src=i+"?sdkid="+e+"&lib="+t;var a=document.getElementsByTagName("script")[0];a.parentNode.insertBefore(o,a)}}(window,document,'ttq');ttq.load('${cfg.tiktokPixelId}');ttq.page();`);
  }

  const gtagIds = [cfg.ga4MeasurementId, cfg.googleAdsConversionId].filter(Boolean) as string[];
  if (gtagIds.length && !window.gtag) {
    inject(`https://www.googletagmanager.com/gtag/js?id=${gtagIds[0]}`);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer!.push(args);
    };
    window.gtag("js", new Date());
    for (const id of gtagIds) window.gtag("config", id);
  }

  window.__nmrPixels = {
    fire(name, opts = {}) {
      if (!cfg.enabled) return;
      const m = MAP[name];
      if (!m) return;
      const value = opts.valueCents != null ? opts.valueCents / 100 : undefined;
      const eventId = opts.eventId;

      try {
        if (m.meta && window.fbq) {
          const data = value != null ? { value, currency: "USD" } : {};
          const dedup = eventId ? { eventID: eventId } : undefined;
          window.fbq(m.metaCustom ? "trackCustom" : "track", m.meta, data, dedup);
        }
        if (m.tiktok && window.ttq) {
          window.ttq.track(m.tiktok, {
            ...(value != null ? { value, currency: "USD" } : {}),
            ...(eventId ? { event_id: eventId } : {}),
          });
        }
        if (m.ga4 && window.gtag && cfg.ga4MeasurementId) {
          window.gtag("event", m.ga4, {
            ...(value != null ? { value, currency: "USD" } : {}),
            ...(eventId && m.ga4 === "purchase" ? { transaction_id: eventId } : {}),
          });
        }
        // Google Ads conversion when a label is mapped for this event
        const label = cfg.googleAdsLabels?.[name];
        if (label && window.gtag && cfg.googleAdsConversionId) {
          window.gtag("event", "conversion", {
            send_to: `${cfg.googleAdsConversionId}/${label}`,
            ...(value != null ? { value, currency: "USD" } : {}),
            ...(eventId ? { transaction_id: eventId } : {}),
          });
        }
      } catch {
        // pixels must never break the page
      }
    },
  };
}

export default function TrackingScripts() {
  useEffect(() => {
    if (window.__nmrPixelConfig) return; // already initialized this page load
    fetch("/api/tracking-config")
      .then((r) => r.json())
      .then((cfg: PixelConfig) => {
        window.__nmrPixelConfig = cfg;
        setupPixels(cfg);
      })
      .catch(() => {});
  }, []);
  return null;
}
