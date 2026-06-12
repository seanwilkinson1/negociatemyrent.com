"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FieldLabel, inputClass } from "@/components/ui";

export default function AdminLogin() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: fd.get("email"), password: fd.get("password") }),
    });
    if (res.ok) {
      router.refresh();
    } else {
      setError("Invalid credentials");
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-pine-950 px-5">
      <form onSubmit={onSubmit} className="w-full max-w-sm rounded-2xl bg-white p-7">
        <p className="font-display text-xl font-semibold">NMR Admin</p>
        <div className="mt-5">
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <input id="email" name="email" type="email" required className={inputClass} />
        </div>
        <div className="mt-4">
          <FieldLabel htmlFor="password">Password</FieldLabel>
          <input id="password" name="password" type="password" required className={inputClass} />
        </div>
        {error && <p className="mt-3 text-sm text-red-700">{error}</p>}
        <button
          type="submit"
          disabled={busy}
          className="mt-5 w-full rounded-full bg-pine-700 px-6 py-3 font-semibold text-white disabled:opacity-60"
        >
          {busy ? "Signing in…" : "Sign in"}
        </button>
        <p className="mt-3 text-xs text-ink/40">Mock mode: any email, password “admin”.</p>
      </form>
    </main>
  );
}
