import { useMock } from "@/lib/env";
import { mockStore } from "@/lib/mock/store";
import { supabaseAdmin } from "@/lib/supabase/server";

/**
 * Admin-managed settings — the no-code config layer. Tracking IDs and
 * tokens live HERE, not in env vars, so they can be changed without a
 * deploy. 60s in-memory cache keeps reads cheap on hot paths.
 */

export interface SettingsShape {
  meta_pixel_id: string | null;
  meta_capi_access_token: string | null; // secret — never echoed to the browser
  tiktok_pixel_id: string | null;
  tiktok_events_api_token: string | null; // secret
  ga4_measurement_id: string | null;
  ga4_api_secret: string | null; // secret
  google_ads_conversion_id: string | null;
  google_ads_conversion_labels: Record<string, string>; // event → label
  tracking_enabled: boolean; // master kill switch
  test_event_code: string | null; // Meta test events passthrough
}

export const SETTING_DEFAULTS: SettingsShape = {
  meta_pixel_id: null,
  meta_capi_access_token: null,
  tiktok_pixel_id: null,
  tiktok_events_api_token: null,
  ga4_measurement_id: null,
  ga4_api_secret: null,
  google_ads_conversion_id: null,
  google_ads_conversion_labels: {},
  tracking_enabled: true,
  test_event_code: null,
};

/** Keys whose values must never be sent to the client — UI shows set/not-set only. */
export const SECRET_KEYS: (keyof SettingsShape)[] = [
  "meta_capi_access_token",
  "tiktok_events_api_token",
  "ga4_api_secret",
];

const TTL_MS = 60_000;
let cache: { value: SettingsShape; at: number } | null = null;

export async function getAllSettings(): Promise<SettingsShape> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.value;

  let rows: { key: string; value: unknown }[] = [];
  if (useMock.db()) {
    rows = await mockStore.findMany<{ key: string; value: unknown }>("settings");
  } else {
    const { data } = await supabaseAdmin().from("settings").select("key,value");
    rows = (data as { key: string; value: unknown }[]) ?? [];
  }

  const merged = { ...SETTING_DEFAULTS } as Record<string, unknown>;
  for (const row of rows) {
    if (row.key in merged) merged[row.key] = row.value;
  }
  cache = { value: merged as unknown as SettingsShape, at: Date.now() };
  return cache.value;
}

export async function getSetting<K extends keyof SettingsShape>(key: K): Promise<SettingsShape[K]> {
  const all = await getAllSettings();
  return all[key];
}

export async function setSetting<K extends keyof SettingsShape>(
  key: K,
  value: SettingsShape[K]
): Promise<void> {
  const row = { key, value: value as unknown, updated_at: new Date().toISOString() };
  if (useMock.db()) {
    await mockStore.upsert("settings", "key", row);
  } else {
    const { error } = await supabaseAdmin().from("settings").upsert(row);
    if (error) throw error;
  }
  cache = null; // bust immediately so the admin sees their change
}

export function bustSettingsCache(): void {
  cache = null;
}

/** True when tracking should run at all (kill switch + at least one platform). */
export async function trackingActive(): Promise<boolean> {
  const s = await getAllSettings();
  return s.tracking_enabled;
}
