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
    "inline-block rounded-full px-8 py-4 text-center text-lg font-semibold transition-transform active:scale-[0.98]";
  const styles =
    variant === "primary"
      ? "bg-pine-700 text-white shadow-lg shadow-pine-900/20 hover:bg-pine-800"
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
  tone = "cream",
}: {
  children: ReactNode;
  className?: string;
  tone?: "cream" | "white" | "dark" | "tint";
}) {
  const tones = {
    cream: "bg-cream",
    white: "bg-white",
    dark: "bg-pine-950 text-pine-50",
    tint: "bg-pine-50",
  };
  return (
    <section className={`${tones[tone]} px-5 py-16 sm:py-24 ${className}`}>
      <div className="mx-auto w-full max-w-3xl">{children}</div>
    </section>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-pine-600">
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
    <Tag className={`font-display text-3xl leading-tight font-semibold sm:text-5xl ${className}`}>
      {children}
    </Tag>
  );
}

export function Money({ children }: { children: ReactNode }) {
  return <span className="font-semibold text-pine-700">{children}</span>;
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-pine-100 bg-white p-6 shadow-sm ${className}`}>
      {children}
    </div>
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
  "w-full rounded-xl border border-pine-200 bg-white px-4 py-3 text-base outline-none transition-colors focus:border-pine-500 focus:ring-2 focus:ring-pine-100";

export function GuaranteeBox({ compact = false }: { compact?: boolean }) {
  return (
    <div className="rounded-2xl border-2 border-pine-700 bg-pine-50 p-6 sm:p-8">
      <p className="mb-2 text-sm font-bold tracking-wide text-pine-700 uppercase">
        The 25% Guarantee
      </p>
      <p className={`font-display ${compact ? "text-xl" : "text-2xl sm:text-3xl"} leading-snug font-semibold`}>
        If your landlord doesn&apos;t reduce the proposed increase by at least 25%, we refund
        every penny.
      </p>
      {!compact && (
        <p className="mt-3 text-base text-ink/70">
          Just forward us their final written offer within 45 days of getting your kit.{" "}
          <Link href="/guarantee-terms" className="underline underline-offset-2">
            Full terms
          </Link>
        </p>
      )}
    </div>
  );
}
