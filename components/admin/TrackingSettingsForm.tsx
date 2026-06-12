"use client";

import { useEffect, useState } from "react";
import { inputClass } from "@/components/ui";

interface FieldDef {
  key: string;
  label: string;
  secret?: boolean;
  placeholder?: string;
  help?: string;
  json?: boolean;
}

const FIELDS: { group: string; testPlatform?: string; fields: FieldDef[] }[] = [
  {
    group: "Meta (Facebook/Instagram)",
    testPlatform: "meta",
    fields: [
      { key: "meta_pixel_id", label: "Pixel ID", placeholder: "1234567890" },
      { key: "meta_capi_access_token", label: "Conversions API access token", secret: true },
      { key: "test_event_code", label: "Test event code", placeholder: "TEST12345", help: "From Events Manager → Test events. Clear when going live." },
    ],
  },
  {
    group: "TikTok",
    testPlatform: "tiktok",
    fields: [
      { key: "tiktok_pixel_id", label: "Pixel ID", placeholder: "C0XXXXXXXXX" },
      { key: "tiktok_events_api_token", label: "Events API access token", secret: true },
    ],
  },
  {
    group: "Google Analytics 4",
    testPlatform: "ga4",
    fields: [
      { key: "ga4_measurement_id", label: "Measurement ID", placeholder: "G-XXXXXXXXXX" },
      { key: "ga4_api_secret", label: "Measurement Protocol API secret", secret: true },
    ],
  },
  {
    group: "Google Ads",
    fields: [
      { key: "google_ads_conversion_id", label: "Conversion ID", placeholder: "AW-123456789" },
      {
        key: "google_ads_conversion_labels",
        label: "Conversion labels (JSON: event → label)",
        json: true,
        placeholder: '{"purchase_kit":"AbCdEfGh","check_completed":"XyZ123"}',
      },
    ],
  },
];

export default function TrackingSettingsForm() {
  const [settings, setSettings] = useState<Record<string, unknown> | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [msgs, setMsgs] = useState<Record<string, string>>({});
  const [testResults, setTestResults] = useState<Record<string, string>>({});

  async function load() {
    const res = await fetch("/api/admin/settings");
    const data = await res.json();
    setSettings(data.settings);
  }
  useEffect(() => {
    // async fetch → setState in the promise callback (not synchronously)
    void Promise.resolve().then(load);
  }, []);

  async function save(key: string, value: unknown) {
    setSaving(key);
    setMsgs((m) => ({ ...m, [key]: "" }));
    const res = await fetch("/api/admin/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key, value }),
    });
    const data = await res.json();
    setMsgs((m) => ({ ...m, [key]: res.ok ? "Saved ✓" : data.error || "failed" }));
    setSaving(null);
    setDrafts((d) => {
      const next = { ...d };
      delete next[key];
      return next;
    });
    load();
  }

  async function sendTest(platform: string) {
    setTestResults((t) => ({ ...t, [platform]: "sending…" }));
    const res = await fetch("/api/admin/tracking-test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ platform }),
    });
    const data = await res.json();
    const r = data.result;
    setTestResults((t) => ({
      ...t,
      [platform]: r ? `${r.status.toUpperCase()} — ${r.detail}` : data.error || "failed",
    }));
  }

  if (!settings) return <p className="text-sm text-ink/40">Loading…</p>;

  const enabled = Boolean(settings.tracking_enabled);

  return (
    <div className="space-y-6">
      {/* Kill switch */}
      <div className={`flex items-center justify-between rounded-2xl border-2 p-5 ${enabled ? "border-pine-300 bg-white" : "border-red-300 bg-red-50"}`}>
        <div>
          <p className="font-semibold">Master tracking switch</p>
          <p className="text-sm text-ink/60">
            {enabled
              ? "Tracking is ON — pixels load and server conversions send (where configured)."
              : "Tracking is OFF — no pixels load, no server events send. Dev/consent-safe."}
          </p>
        </div>
        <button
          onClick={() => save("tracking_enabled", !enabled)}
          disabled={saving === "tracking_enabled"}
          className={`rounded-full px-5 py-2 text-sm font-bold text-white ${enabled ? "bg-pine-700" : "bg-red-600"}`}
        >
          {enabled ? "ON — turn off" : "OFF — turn on"}
        </button>
      </div>

      {FIELDS.map((group) => (
        <div key={group.group} className="rounded-2xl border border-pine-100 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">{group.group}</h2>
            {group.testPlatform && (
              <button
                onClick={() => sendTest(group.testPlatform!)}
                className="rounded-full border-2 border-pine-700 px-4 py-1.5 text-xs font-semibold text-pine-700 hover:bg-pine-50"
              >
                Send test event
              </button>
            )}
          </div>
          {group.testPlatform && testResults[group.testPlatform] && (
            <p className="mt-2 rounded-lg bg-pine-50 px-3 py-2 font-mono text-xs break-all text-ink/70">
              {testResults[group.testPlatform]}
            </p>
          )}
          <div className="mt-4 space-y-4">
            {group.fields.map((f) => {
              const isSet = f.secret ? Boolean(settings[f.key]) : Boolean(settings[f.key]);
              const current = f.secret
                ? ""
                : f.json
                  ? JSON.stringify(settings[f.key] ?? {})
                  : String(settings[f.key] ?? "");
              const draft = drafts[f.key];
              return (
                <div key={f.key}>
                  <label className="mb-1 flex items-center gap-2 text-sm font-medium">
                    {f.label}
                    {f.secret && (
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${isSet ? "bg-pine-100 text-pine-800" : "bg-ink/10 text-ink/50"}`}>
                        {isSet ? "SET" : "NOT SET"}
                      </span>
                    )}
                  </label>
                  <div className="flex gap-2">
                    <input
                      type={f.secret ? "password" : "text"}
                      value={draft ?? current}
                      onChange={(e) => setDrafts((d) => ({ ...d, [f.key]: e.target.value }))}
                      placeholder={f.secret ? (isSet ? "•••••••• (enter new value to replace)" : f.placeholder ?? "") : f.placeholder}
                      className={inputClass}
                      autoComplete="off"
                    />
                    <button
                      onClick={() => save(f.key, draft ?? current)}
                      disabled={saving === f.key || draft === undefined}
                      className="shrink-0 rounded-full bg-pine-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
                    >
                      {saving === f.key ? "…" : "Save"}
                    </button>
                  </div>
                  {f.help && <p className="mt-1 text-xs text-ink/40">{f.help}</p>}
                  {msgs[f.key] && <p className="mt-1 text-xs text-pine-700">{msgs[f.key]}</p>}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
