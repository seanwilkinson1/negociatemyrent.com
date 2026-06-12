/** Animated semicircular leverage gauge (pure SVG + CSS, server-renderable). */
export default function LeverageDial({ score }: { score: number }) {
  const r = 80;
  const circumference = Math.PI * r; // semicircle
  const filled = (score / 100) * circumference;
  const color = score >= 70 ? "#176447" : score >= 40 ? "#e8b54d" : "#b45309";
  const label = score >= 70 ? "Strong leverage" : score >= 40 ? "Real leverage" : "Limited leverage";

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 200 110" className="w-64 sm:w-72">
        <path
          d="M 20 100 A 80 80 0 0 1 180 100"
          fill="none"
          stroke="#dcefe5"
          strokeWidth="16"
          strokeLinecap="round"
        />
        <path
          d="M 20 100 A 80 80 0 0 1 180 100"
          fill="none"
          stroke={color}
          strokeWidth="16"
          strokeLinecap="round"
          strokeDasharray={`${filled} ${circumference}`}
          className="dial-arc"
          style={{ "--dial-circumference": `${circumference}` } as React.CSSProperties}
        />
        <text
          x="100"
          y="88"
          textAnchor="middle"
          className="font-display"
          fontSize="44"
          fontWeight="600"
          fill="#14201b"
        >
          {score}
        </text>
        <text x="100" y="106" textAnchor="middle" fontSize="11" fill="#14201b" opacity="0.5">
          LEVERAGE SCORE / 100
        </text>
      </svg>
      <p className="mt-2 font-display text-xl font-semibold" style={{ color }}>
        {label}
      </p>
    </div>
  );
}
