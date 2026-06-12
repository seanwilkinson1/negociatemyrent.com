/** The verdict stamp — letterpress mark, green ink for a strong case. */
export default function Stamp({
  verdict,
  className = "",
}: {
  verdict: "STRONG CASE" | "WORTH FIGHTING" | "LIMITED UPSIDE";
  className?: string;
}) {
  const color =
    verdict === "STRONG CASE"
      ? "text-pine-700"
      : verdict === "WORTH FIGHTING"
        ? "text-pine-600"
        : "text-ink/60";
  return (
    <span className={`stamp text-2xl sm:text-4xl ${color} ${className}`} aria-label={`Verdict: ${verdict}`}>
      {verdict}
    </span>
  );
}
