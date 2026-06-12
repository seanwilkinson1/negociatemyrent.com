"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { inputClass } from "@/components/ui";
import type { CityConcession, CityGeneratedContent } from "@/lib/city/data";

async function cityAction(body: Record<string, unknown>): Promise<Record<string, unknown>> {
  const res = await fetch("/api/admin/cities", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return res.json();
}

export function SeedButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      onClick={async () => {
        setBusy(true);
        await cityAction({ action: "seed" });
        setBusy(false);
        router.refresh();
      }}
      disabled={busy}
      className="rounded-full bg-pine-700 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
    >
      {busy ? "Seeding…" : "Seed the 5 launch cities"}
    </button>
  );
}

export function CityPipelineButtons({ slug, status, qualityScore }: { slug: string; status: string; qualityScore: number | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  async function run(action: string, extra: Record<string, unknown> = {}) {
    setBusy(action);
    setMsg(null);
    const result = await cityAction({ action, slug, ...extra });
    if (result.error) {
      if (result.needsOverride && confirm(`${result.error}\n\nPublish anyway?`)) {
        const retry = await cityAction({ action, slug, overrideQuality: true });
        setMsg(retry.error ? String(retry.error) : "Published with quality override.");
      } else {
        setMsg(String(result.error));
      }
    } else if (action === "generate") {
      setMsg(`Quality score: ${result.qualityScore}${result.passed ? " ✓ passed" : " — below 80, kept as draft"}`);
    } else {
      setMsg("Done ✓");
    }
    setBusy(null);
    router.refresh();
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => run("refresh_data")}
          disabled={!!busy}
          className="rounded-full border-2 border-pine-700 px-4 py-1.5 text-xs font-semibold text-pine-700 disabled:opacity-50"
        >
          {busy === "refresh_data" ? "Pulling market data…" : "Refresh market data"}
        </button>
        <button
          onClick={() => run("generate")}
          disabled={!!busy}
          className="rounded-full border-2 border-pine-700 px-4 py-1.5 text-xs font-semibold text-pine-700 disabled:opacity-50"
        >
          {busy === "generate" ? "Generating + gating…" : "Generate / refresh content"}
        </button>
        {status === "published" ? (
          <button
            onClick={() => run("unpublish")}
            disabled={!!busy}
            className="rounded-full border border-red-400 px-4 py-1.5 text-xs font-semibold text-red-700 disabled:opacity-50"
          >
            Unpublish
          </button>
        ) : (
          <button
            onClick={() => run("publish")}
            disabled={!!busy}
            className="rounded-full bg-pine-700 px-5 py-1.5 text-xs font-bold text-white disabled:opacity-50"
          >
            {busy === "publish" ? "Publishing…" : `Publish${qualityScore != null && qualityScore < 80 ? " (needs override)" : ""}`}
          </button>
        )}
      </div>
      {msg && <p className="mt-2 text-sm text-ink/60">{msg}</p>}
    </div>
  );
}

export function CityContentEditor({ slug, content }: { slug: string; content: CityGeneratedContent }) {
  const router = useRouter();
  const [howTo, setHowTo] = useState(content.howTo ?? "");
  const [faqJson, setFaqJson] = useState(JSON.stringify(content.faq ?? [], null, 2));
  const [summary, setSummary] = useState(content.concessionSummary ?? "");
  const [metaDesc, setMetaDesc] = useState(content.metaDescription ?? "");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function save() {
    setBusy(true);
    setMsg(null);
    let faq: unknown;
    try {
      faq = JSON.parse(faqJson);
    } catch {
      setMsg("FAQ JSON is invalid");
      setBusy(false);
      return;
    }
    const result = await cityAction({
      action: "save_content",
      slug,
      howTo,
      faq,
      concessionSummary: summary,
      metaDescription: metaDesc,
    });
    setMsg(result.error ? String(result.error) : `Saved — re-scored: ${result.qualityScore}/100`);
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="mb-1 text-sm font-medium">Editorial (## headings + paragraphs)</p>
        <textarea value={howTo} onChange={(e) => setHowTo(e.target.value)} rows={18}
          className="w-full rounded-xl border border-pine-200 bg-white p-3 font-mono text-xs leading-relaxed" />
      </div>
      <div>
        <p className="mb-1 text-sm font-medium">FAQ (JSON: [{`{"q","a"}`} ×5])</p>
        <textarea value={faqJson} onChange={(e) => setFaqJson(e.target.value)} rows={10}
          className="w-full rounded-xl border border-pine-200 bg-white p-3 font-mono text-xs leading-relaxed" />
      </div>
      <div>
        <p className="mb-1 text-sm font-medium">Concession summary sentence</p>
        <input value={summary} onChange={(e) => setSummary(e.target.value)} className={inputClass} />
      </div>
      <div>
        <p className="mb-1 text-sm font-medium">Meta description</p>
        <input value={metaDesc} onChange={(e) => setMetaDesc(e.target.value)} className={inputClass} />
      </div>
      <button onClick={save} disabled={busy}
        className="rounded-full bg-pine-700 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50">
        {busy ? "Saving + re-scoring…" : "Save content"}
      </button>
      {msg && <p className="text-sm text-ink/60">{msg}</p>}
    </div>
  );
}

export function CityConcessionPanel({ slug, concessions }: { slug: string; concessions: CityConcession[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const real = concessions.filter((c) => !c.needs_research);
  const placeholders = concessions.length - real.length;

  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const fd = new FormData(e.currentTarget);
    await cityAction({
      action: "add_concession",
      slug,
      propertyName: fd.get("propertyName"),
      offerText: fd.get("offerText"),
      sourceUrl: fd.get("sourceUrl"),
      dateSeen: fd.get("dateSeen"),
    });
    (e.target as HTMLFormElement).reset?.();
    setBusy(false);
    router.refresh();
  }

  return (
    <div>
      {placeholders > 0 && (
        <p className="mb-2 text-xs text-amber-700">
          {placeholders} placeholder slot{placeholders === 1 ? "" : "s"} (needs_research) — the page
          shows &quot;we&apos;re tracking&quot; until real entries replace them.
        </p>
      )}
      {real.length > 0 && (
        <ul className="mb-3 space-y-2">
          {real.map((c) => {
            const idx = concessions.indexOf(c);
            return (
              <li key={idx} className="flex items-start justify-between gap-3 rounded-lg bg-pine-50 px-3 py-2 text-sm">
                <span>
                  <strong>{c.propertyName}</strong>: {c.offerText}{" "}
                  <span className="text-xs text-ink/40">({c.dateSeen})</span>
                </span>
                <button
                  onClick={async () => {
                    await cityAction({ action: "remove_concession", slug, index: idx });
                    router.refresh();
                  }}
                  className="text-xs text-red-600 underline"
                >
                  remove
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <form onSubmit={add} className="grid grid-cols-2 gap-3">
        <input name="propertyName" required placeholder="Property name" className={inputClass} />
        <input name="offerText" required placeholder='Offer ("8 weeks free")' className={inputClass} />
        <input name="sourceUrl" placeholder="Source URL" className={inputClass} />
        <input name="dateSeen" type="date" className={inputClass} />
        <button type="submit" disabled={busy}
          className="col-span-2 rounded-full bg-pine-700 py-2 text-sm font-semibold text-white disabled:opacity-50">
          {busy ? "Adding…" : "Add concession"}
        </button>
      </form>
    </div>
  );
}
