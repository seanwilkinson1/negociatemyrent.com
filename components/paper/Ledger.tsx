import type { ReactNode } from "react";

/**
 * Receipt/ledger table: ruled lines, right-aligned tabular-mono figures.
 * Used for the offer stack, vacancy math, and results comparisons.
 */

export interface LedgerLine {
  label: ReactNode;
  sublabel?: ReactNode;
  figure: ReactNode;
  /** pine = our number / money saved; clay = the landlord's number; ink = neutral */
  tone?: "pine" | "clay" | "ink" | "muted" | "struck";
}

const FIGURE_TONES: Record<NonNullable<LedgerLine["tone"]>, string> = {
  pine: "text-pine-700 font-semibold",
  clay: "text-clay-600 font-semibold",
  ink: "text-ink font-medium",
  muted: "text-ink/45",
  struck: "text-ink/40 line-through",
};

export default function Ledger({
  lines,
  total,
  className = "",
}: {
  lines: LedgerLine[];
  total?: LedgerLine;
  className?: string;
}) {
  return (
    <div className={`rounded border border-ink/15 bg-white ${className}`}>
      {lines.map((line, i) => (
        <div key={i} className="ledger-row flex items-baseline justify-between gap-4 px-5 py-3.5">
          <div className="min-w-0">
            <p className="text-[15px] leading-snug">{line.label}</p>
            {line.sublabel && <p className="mt-0.5 text-xs leading-snug text-ink/50">{line.sublabel}</p>}
          </div>
          <p className={`figure shrink-0 text-right text-[15px] ${FIGURE_TONES[line.tone ?? "ink"]}`}>
            {line.figure}
          </p>
        </div>
      ))}
      {total && (
        <div className="ledger-total flex items-baseline justify-between gap-4 bg-paper-dark px-5 py-4">
          <p className="font-display text-lg font-medium">{total.label}</p>
          <p className={`figure shrink-0 text-right text-xl ${FIGURE_TONES[total.tone ?? "pine"]}`}>
            {total.figure}
          </p>
        </div>
      )}
    </div>
  );
}
