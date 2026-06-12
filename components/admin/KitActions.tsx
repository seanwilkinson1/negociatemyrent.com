"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { inputClass } from "@/components/ui";
import type { Concession } from "@/lib/types";

async function kitAction(body: Record<string, unknown>): Promise<{ ok?: boolean; error?: string }> {
  const res = await fetch("/api/admin/kit", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return res.json();
}

export function ConcessionPanel({
  kitId,
  concessions,
  links,
}: {
  kitId: string;
  concessions: Concession[];
  links: { label: string; url: string }[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    const result = await kitAction({
      kitId,
      action: "add_concession",
      propertyName: fd.get("propertyName"),
      offerText: fd.get("offerText"),
      sourceUrl: fd.get("sourceUrl"),
      dateSeen: fd.get("dateSeen"),
    });
    if (result.error) setError(result.error);
    else (e.target as HTMLFormElement).reset?.();
    setBusy(false);
    router.refresh();
  }

  async function remove(index: number) {
    await kitAction({ kitId, action: "remove_concession", index });
    router.refresh();
  }

  return (
    <div>
      <p className="mb-2 text-xs font-semibold text-ink/50 uppercase">Research links</p>
      <div className="flex flex-wrap gap-2">
        {links.map((l) => (
          <a
            key={l.url + l.label}
            href={l.url}
            target="_blank"
            rel="noreferrer"
            className="rounded-full bg-pine-50 px-3 py-1.5 text-xs font-medium text-pine-800 hover:bg-pine-100"
          >
            {l.label} ↗
          </a>
        ))}
      </div>

      {concessions.length > 0 && (
        <ul className="mt-4 space-y-2">
          {concessions.map((c, i) => (
            <li key={i} className="flex items-start justify-between gap-3 rounded-lg bg-pine-50 px-3 py-2 text-sm">
              <span>
                <strong>{c.propertyName}</strong>: {c.offerText}{" "}
                <span className="text-xs text-ink/40">({c.dateSeen})</span>
              </span>
              <button onClick={() => remove(i)} className="text-xs text-red-600 underline">
                remove
              </button>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={add} className="mt-4 grid grid-cols-2 gap-3">
        <input name="propertyName" required placeholder="Property name" className={inputClass} />
        <input name="offerText" required placeholder='Offer ("6 weeks free")' className={inputClass} />
        <input name="sourceUrl" placeholder="Source URL" className={inputClass} />
        <input name="dateSeen" type="date" className={inputClass} />
        <button
          type="submit"
          disabled={busy}
          className="col-span-2 rounded-full bg-pine-700 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
        >
          {busy ? "Adding…" : "Add concession"}
        </button>
        {error && <p className="col-span-2 text-sm text-red-700">{error}</p>}
      </form>
    </div>
  );
}

export function RegenButtons({ kitId }: { kitId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(action: "regenerate_synthesis" | "regenerate_letter") {
    setBusy(action);
    setError(null);
    const result = await kitAction({ kitId, action });
    if (result.error) setError(result.error);
    setBusy(null);
    router.refresh();
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        onClick={() => run("regenerate_synthesis")}
        disabled={!!busy}
        className="rounded-full border-2 border-pine-700 px-5 py-2 text-sm font-semibold text-pine-700 hover:bg-pine-50 disabled:opacity-50"
      >
        {busy === "regenerate_synthesis" ? "Re-running synthesis…" : "Regenerate synthesis + letter"}
      </button>
      <button
        onClick={() => run("regenerate_letter")}
        disabled={!!busy}
        className="rounded-full border-2 border-pine-700 px-5 py-2 text-sm font-semibold text-pine-700 hover:bg-pine-50 disabled:opacity-50"
      >
        {busy === "regenerate_letter" ? "Re-drafting letter…" : "Regenerate letter only"}
      </button>
      {error && <p className="text-sm text-red-700">{error}</p>}
    </div>
  );
}

export function LetterEditor({
  kitId,
  letterText,
  validatorFlags,
  delivered,
}: {
  kitId: string;
  letterText: string;
  validatorFlags: string[];
  delivered: boolean;
}) {
  const router = useRouter();
  const [text, setText] = useState(letterText);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [flags, setFlags] = useState(validatorFlags);

  async function save() {
    setBusy("save");
    setError(null);
    const result = await kitAction({ kitId, action: "save_letter", letterText: text });
    if (result.error) setError(result.error);
    else setFlags((result as { validatorFlags?: string[] }).validatorFlags ?? []);
    setBusy(null);
    router.refresh();
  }

  async function deliver(override = false) {
    if (!confirm(override ? "Deliver DESPITE validator flags?" : "Approve & deliver this kit?")) return;
    setBusy("deliver");
    setError(null);
    const result = await kitAction({ kitId, action: "deliver", overrideValidator: override });
    if (result.error) setError(result.error);
    setBusy(null);
    router.refresh();
  }

  return (
    <div>
      {flags.length > 0 && (
        <div className="mb-3 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
          <strong>Validator flags:</strong> {flags.join("; ")}
        </div>
      )}
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={22}
        disabled={delivered}
        className="w-full rounded-xl border border-pine-200 bg-white p-4 font-mono text-sm leading-relaxed outline-none focus:border-pine-500"
      />
      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
      {!delivered && (
        <div className="mt-3 flex flex-wrap gap-3">
          <button
            onClick={save}
            disabled={!!busy || text === letterText}
            className="rounded-full border-2 border-pine-700 px-5 py-2 text-sm font-semibold text-pine-700 hover:bg-pine-50 disabled:opacity-50"
          >
            {busy === "save" ? "Saving…" : "Save edits"}
          </button>
          <button
            onClick={() => deliver(false)}
            disabled={!!busy || text !== letterText}
            className="rounded-full bg-pine-700 px-6 py-2 text-sm font-bold text-white hover:bg-pine-800 disabled:opacity-50"
          >
            {busy === "deliver" ? "Delivering…" : "✓ Approve & Deliver"}
          </button>
          {flags.length > 0 && (
            <button
              onClick={() => deliver(true)}
              disabled={!!busy}
              className="rounded-full border border-red-400 px-4 py-2 text-xs text-red-700 disabled:opacity-50"
            >
              Deliver despite flags
            </button>
          )}
        </div>
      )}
      {text !== letterText && !delivered && (
        <p className="mt-2 text-xs text-amber-700">Unsaved edits — save before delivering.</p>
      )}
    </div>
  );
}

export function ResearchJsonEditor({ kitId, researchJson }: { kitId: string; researchJson: string }) {
  const router = useRouter();
  const [text, setText] = useState(researchJson);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  async function save() {
    setBusy(true);
    setError(null);
    const result = await kitAction({ kitId, action: "save_research", researchJson: text });
    if (result.error) setError(result.error);
    setBusy(false);
    router.refresh();
  }

  return (
    <div>
      <button onClick={() => setOpen(!open)} className="text-xs text-pine-700 underline">
        {open ? "hide raw research JSON" : "edit raw research JSON"}
      </button>
      {open && (
        <div className="mt-2">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={16}
            className="w-full rounded-xl border border-pine-200 bg-white p-3 font-mono text-xs leading-relaxed"
          />
          {error && <p className="mt-1 text-sm text-red-700">{error}</p>}
          <button
            onClick={save}
            disabled={busy}
            className="mt-2 rounded-full border-2 border-pine-700 px-4 py-1.5 text-xs font-semibold text-pine-700 disabled:opacity-50"
          >
            {busy ? "Saving…" : "Save research JSON"}
          </button>
        </div>
      )}
    </div>
  );
}
