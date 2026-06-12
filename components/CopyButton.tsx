"use client";

import { useState } from "react";

export default function CopyButton({ text, label = "Copy to clipboard" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
      className="rounded-full border-2 border-pine-700 px-6 py-2.5 font-semibold text-pine-700 transition hover:bg-pine-50"
    >
      {copied ? "Copied ✓" : label}
    </button>
  );
}
