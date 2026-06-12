import { createHash } from "crypto";
import { useMock } from "@/lib/env";
import { mockStore } from "@/lib/mock/store";
import { getAllSettings } from "@/lib/settings";
import { fbcFromClickId, type AttributionData } from "./attribution";

/**
 * Server-side conversions — the source of truth for paid platforms.
 * Fans out to Meta CAPI, TikTok Events API, and GA4 Measurement Protocol.
 * Every send is fire-and-forget with a tracking_log row; nothing here may
 * ever throw into the funnel.
 */

export type ServerEventName =
  | "check_completed"
  | "purchase_kit"
  | "purchase_diy"
  | "upsell1_purchase"
  | "radar_purchase"
  | "claim_approved"
  | "test_event";

export interface ServerEventInput {
  name: ServerEventName;
  eventId: string; // shared with the client pixel for dedupe
  email?: string;
  valueCents?: number;
  url?: string;
  attribution?: AttributionData | null;
  testOverride?: boolean; // test button: send even with no real user data
}

// internal event → per-platform event name
const META_EVENTS: Record<ServerEventName, string> = {
  check_completed: "Lead",
  purchase_kit: "Purchase",
  purchase_diy: "Purchase",
  upsell1_purchase: "Purchase",
  radar_purchase: "Purchase",
  claim_approved: "Refund", // custom event — Meta has no standard refund
  test_event: "TestServerEvent",
};
const TIKTOK_EVENTS: Record<ServerEventName, string> = {
  check_completed: "SubmitForm",
  purchase_kit: "CompletePayment",
  purchase_diy: "CompletePayment",
  upsell1_purchase: "CompletePayment",
  radar_purchase: "CompletePayment",
  claim_approved: "Refund",
  test_event: "TestServerEvent",
};
const GA4_EVENTS: Record<ServerEventName, string> = {
  check_completed: "generate_lead",
  purchase_kit: "purchase",
  purchase_diy: "purchase",
  upsell1_purchase: "purchase",
  radar_purchase: "purchase",
  claim_approved: "refund",
  test_event: "test_server_event",
};

function sha256(v: string): string {
  return createHash("sha256").update(v).digest("hex");
}

function normEmail(email: string): string {
  return email.trim().toLowerCase();
}

async function logSend(platform: string, eventName: string, status: string, summary: string) {
  const row = {
    platform,
    event_name: eventName,
    status,
    response_summary: summary.slice(0, 500),
  };
  try {
    if (useMock.db()) {
      await mockStore.insert("tracking_log", row);
    } else {
      const { supabaseAdmin } = await import("@/lib/supabase/server");
      await supabaseAdmin().from("tracking_log").insert(row);
    }
  } catch (e) {
    console.error("[tracking] failed to write tracking_log", e);
  }
}

async function post(url: string, body: unknown, headers: Record<string, string> = {}) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  });
  const text = await res.text().catch(() => "");
  return { ok: res.ok, status: res.status, text: text.slice(0, 400) };
}

/**
 * Fire a conversion to every configured platform. Resolves when all sends
 * settle; callers should NOT await on hot paths — call void sendServerEvent().
 * Returns per-platform results (used by the admin test button).
 */
export async function sendServerEvent(
  input: ServerEventInput
): Promise<{ platform: string; status: string; detail: string }[]> {
  const results: { platform: string; status: string; detail: string }[] = [];
  let s;
  try {
    s = await getAllSettings();
  } catch (e) {
    return [{ platform: "all", status: "error", detail: `settings unavailable: ${e}` }];
  }
  if (!s.tracking_enabled) {
    return [{ platform: "all", status: "skipped", detail: "tracking_enabled=false (kill switch)" }];
  }

  const now = Math.floor(Date.now() / 1000);
  const value = (input.valueCents ?? 0) / 100;
  const lastTouch = input.attribution?.last ?? input.attribution?.first;
  const pageUrl = input.url ?? "https://negotiatemyrent.com/";

  const tasks: Promise<void>[] = [];

  // ── Meta CAPI ─────────────────────────────────────────────────────────────
  if (s.meta_pixel_id && s.meta_capi_access_token) {
    tasks.push(
      (async () => {
        try {
          const userData: Record<string, unknown> = {};
          if (input.email) userData.em = [sha256(normEmail(input.email))];
          const fbc = fbcFromClickId(lastTouch?.fbclid, lastTouch?.at);
          if (fbc) userData.fbc = fbc;
          if (!input.email && !fbc && !input.testOverride) {
            results.push({ platform: "meta", status: "skipped", detail: "no user data (email/fbc)" });
            return;
          }
          const body: Record<string, unknown> = {
            data: [
              {
                event_name: META_EVENTS[input.name],
                event_time: now,
                event_id: input.eventId,
                action_source: "website",
                event_source_url: pageUrl,
                user_data: Object.keys(userData).length ? userData : { em: [sha256("test@negotiatemyrent.com")] },
                ...(value > 0 ? { custom_data: { value, currency: "USD" } } : {}),
              },
            ],
          };
          if (s.test_event_code) body.test_event_code = s.test_event_code;
          const r = await post(
            `https://graph.facebook.com/v21.0/${s.meta_pixel_id}/events?access_token=${encodeURIComponent(s.meta_capi_access_token!)}`,
            body
          );
          const status = r.ok ? "sent" : "error";
          results.push({ platform: "meta", status, detail: `${r.status} ${r.text}` });
          await logSend("meta", META_EVENTS[input.name], status, `${r.status} ${r.text}`);
        } catch (e) {
          const detail = e instanceof Error ? e.message : String(e);
          results.push({ platform: "meta", status: "error", detail });
          await logSend("meta", META_EVENTS[input.name], "error", detail);
        }
      })()
    );
  } else {
    results.push({ platform: "meta", status: "skipped", detail: "pixel id or CAPI token not set" });
  }

  // ── TikTok Events API ─────────────────────────────────────────────────────
  if (s.tiktok_pixel_id && s.tiktok_events_api_token) {
    tasks.push(
      (async () => {
        try {
          const user: Record<string, unknown> = {};
          if (input.email) user.email = sha256(normEmail(input.email));
          if (lastTouch?.ttclid) user.ttclid = lastTouch.ttclid;
          const body = {
            event_source: "web",
            event_source_id: s.tiktok_pixel_id,
            data: [
              {
                event: TIKTOK_EVENTS[input.name],
                event_time: now,
                event_id: input.eventId,
                user,
                page: { url: pageUrl },
                ...(value > 0 ? { properties: { value, currency: "USD" } } : {}),
              },
            ],
          };
          const r = await post("https://business-api.tiktok.com/open_api/v1.3/event/track/", body, {
            "Access-Token": s.tiktok_events_api_token!,
          });
          // TikTok returns 200 with code!=0 on logical errors
          let ok = r.ok;
          try {
            ok = ok && JSON.parse(r.text).code === 0;
          } catch { /* keep transport status */ }
          const status = ok ? "sent" : "error";
          results.push({ platform: "tiktok", status, detail: `${r.status} ${r.text}` });
          await logSend("tiktok", TIKTOK_EVENTS[input.name], status, `${r.status} ${r.text}`);
        } catch (e) {
          const detail = e instanceof Error ? e.message : String(e);
          results.push({ platform: "tiktok", status: "error", detail });
          await logSend("tiktok", TIKTOK_EVENTS[input.name], "error", detail);
        }
      })()
    );
  } else {
    results.push({ platform: "tiktok", status: "skipped", detail: "pixel id or events token not set" });
  }

  // ── GA4 Measurement Protocol ──────────────────────────────────────────────
  if (s.ga4_measurement_id && s.ga4_api_secret) {
    tasks.push(
      (async () => {
        try {
          const clientId = input.email ? sha256(normEmail(input.email)).slice(0, 16) : `srv.${input.eventId.slice(0, 12)}`;
          const body = {
            client_id: clientId,
            events: [
              {
                name: GA4_EVENTS[input.name],
                params: {
                  ...(value > 0 ? { value, currency: "USD", transaction_id: input.eventId } : {}),
                  engagement_time_msec: 1,
                },
              },
            ],
          };
          const r = await post(
            `https://www.google-analytics.com/mp/collect?measurement_id=${encodeURIComponent(s.ga4_measurement_id!)}&api_secret=${encodeURIComponent(s.ga4_api_secret!)}`,
            body
          );
          // MP returns 204 on accept, no body
          const status = r.ok ? "sent" : "error";
          results.push({ platform: "ga4", status, detail: `${r.status} ${r.text || "(accepted)"}` });
          await logSend("ga4", GA4_EVENTS[input.name], status, `${r.status} ${r.text || "(accepted)"}`);
        } catch (e) {
          const detail = e instanceof Error ? e.message : String(e);
          results.push({ platform: "ga4", status: "error", detail });
          await logSend("ga4", GA4_EVENTS[input.name], "error", detail);
        }
      })()
    );
  } else {
    results.push({ platform: "ga4", status: "skipped", detail: "measurement id or api secret not set" });
  }

  await Promise.allSettled(tasks);
  return results;
}

export async function listTrackingLog(limit = 200): Promise<
  { id: string; platform: string; event_name: string; status: string; response_summary: string | null; created_at: string }[]
> {
  if (useMock.db()) {
    const rows = await mockStore.findMany<{
      id: string; platform: string; event_name: string; status: string; response_summary: string | null; created_at: string;
    }>("tracking_log");
    return rows.sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, limit);
  }
  const { supabaseAdmin } = await import("@/lib/supabase/server");
  const { data } = await supabaseAdmin()
    .from("tracking_log")
    .select()
    .order("created_at", { ascending: false })
    .limit(limit);
  return data ?? [];
}
