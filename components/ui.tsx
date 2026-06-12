import Link from "next/link";
import type { ReactNode } from "react";

export function CTALink({
  href,
  children,
  variant = "primary",
  className = "",
}: {
  href: string;
  children: ReactNode;
  variant?: "primary" | "ghost";
  className?: string;
}) {
  const base =
    "inline-block rounded px-8 py-4 text-center text-base font-semibold tracking-wide transition-colors";
  const styles =
    variant === "primary"
      ? "bg-pine-700 text-white hover:bg-pine-800"
      : "text-pine-700 underline underline-offset-4 hover:text-pine-900";
  return (
    <Link href={href} className={`${base} ${styles} ${className}`}>
      {children}
    </Link>
  );
}

export function Section({
  children,
  className = "",
  tone = "paper",
}: {
  children: ReactNode;
  className?: string;
  tone?: "paper" | "white" | "dark" | "tint" | "cream";
}) {
  const tones = {
    paper: "bg-paper",
    cream: "bg-paper", // legacy alias
    white: "bg-white",
    dark: "bg-ink text-paper",
    tint: "bg-paper-dark",
  };
  return (
    <section className={`${tones[tone]} px-5 py-14 sm:py-20 ${className}`}>
      <div className="mx-auto w-full max-w-3xl">{children}</div>
    </section>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="figure mb-3 text-xs font-semibold tracking-[0.22em] text-pine-600 uppercase">
      {children}
    </p>
  );
}

export function Headline({
  children,
  as: Tag = "h2",
  className = "",
}: {
  children: ReactNode;
  as?: "h1" | "h2" | "h3";
  className?: string;
}) {
  return (
    <Tag className={`font-display text-3xl leading-[1.12] font-medium sm:text-5xl ${className}`}>
      {children}
    </Tag>
  );
}

/** Dollar figures and percentages — always ledger mono. */
export function Money({
  children,
  tone = "pine",
}: {
  children: ReactNode;
  tone?: "pine" | "clay" | "ink";
}) {
  const tones = { pine: "text-pine-700", clay: "text-clay-600", ink: "text-ink" };
  return <span className={`figure font-semibold ${tones[tone]}`}>{children}</span>;
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded border border-ink/10 bg-white p-6 ${className}`}>{children}</div>
  );
}

export function FieldLabel({
  children,
  htmlFor,
}: {
  children: ReactNode;
  htmlFor?: string;
}) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-ink">
      {children}
    </label>
  );
}

export const inputClass =
  "w-full rounded border border-ink/20 bg-white px-4 py-3 text-base outline-none transition-colors focus:border-pine-600 focus:ring-1 focus:ring-pine-600";

export function GuaranteeBox({ compact = false }: { compact?: boolean }) {
  return (
    <div className="rounded border-2 border-pine-700 bg-pine-50 p-6 sm:p-8">
      <p className="figure mb-2 text-xs font-bold tracking-[0.18em] text-pine-700 uppercase">
        The guarantee
      </p>
      <p className={`font-display ${compact ? "text-xl" : "text-2xl sm:text-3xl"} leading-snug font-medium`}>
        If this letter doesn&apos;t cut your proposed increase by at least 25%, you pay nothing.
      </p>
      <p className="mt-3 text-base text-ink/70">
        Forward us their final written offer within 45 days. We refund in full. We can make that
        promise because we know how these numbers get set — and how much room is in them.{" "}
        <Link href="/guarantee-terms" className="underline underline-offset-2">
          Full terms
        </Link>
      </p>
    </div>
  );
}
