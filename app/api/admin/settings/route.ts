import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import {
  getAllSettings,
  setSetting,
  SECRET_KEYS,
  SETTING_DEFAULTS,
  type SettingsShape,
} from "@/lib/settings";

/** GET — settings for the admin UI. Secrets are returned as set/not-set only. */
export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const all = await getAllSettings();
  const sanitized: Record<string, unknown> = {};
  for (const key of Object.keys(SETTING_DEFAULTS) as (keyof SettingsShape)[]) {
    sanitized[key] = SECRET_KEYS.includes(key) ? Boolean(all[key]) : all[key];
  }
  return NextResponse.json({ settings: sanitized, secretKeys: SECRET_KEYS });
}

/** POST — save one field. Secrets accept a new value or empty string to clear. */
export async function POST(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { key, value } = await req.json().catch(() => ({}));
  if (typeof key !== "string" || !(key in SETTING_DEFAULTS)) {
    return NextResponse.json({ error: `unknown setting: ${key}` }, { status: 400 });
  }
  const k = key as keyof SettingsShape;

  let v: unknown = value;
  if (k === "tracking_enabled") {
    v = Boolean(value);
  } else if (k === "google_ads_conversion_labels") {
    if (typeof value === "string") {
      try {
        v = value.trim() ? JSON.parse(value) : {};
      } catch {
        return NextResponse.json({ error: "labels must be valid JSON (event → label map)" }, { status: 400 });
      }
    }
    if (typeof v !== "object" || v === null || Array.isArray(v)) {
      return NextResponse.json({ error: "labels must be a JSON object" }, { status: 400 });
    }
  } else {
    const s = String(value ?? "").trim();
    v = s === "" ? null : s;
  }

  await setSetting(k, v as SettingsShape[typeof k]);
  return NextResponse.json({ ok: true });
}
