/**
 * The hero artifact: a typeset, partially-redacted negotiation letter in
 * pure HTML/CSS. The product IS the visual.
 */
export default function HeroLetter() {
  return (
    <div className="paper letter-artifact mx-auto max-w-md rounded p-7 sm:p-9" aria-hidden>
      <div className="font-display text-[13px] leading-[1.75] text-ink/85 sm:text-[14px]">
        <p className="figure mb-5 text-[11px] text-ink/40">
          RE: Lease renewal — Unit <span className="redacted">B204</span>
        </p>
        <p>
          Dear <span className="redacted">Ms. Calloway</span>,
        </p>
        <p className="mt-3">
          Thank you for the renewal offer of <span className="figure text-clay-600">$2,270</span>.
          Before I sign, some context on the current market:{" "}
          <span className="letter-highlight">
            seven comparable units within two miles are asking $1,950–$2,080
          </span>
          , and three are offering <span className="letter-highlight">six weeks free</span> on
          move-in.
        </p>
        <p className="mt-3">
          A turnover on this unit — vacancy, make-ready, re-leasing — runs roughly{" "}
          <span className="figure font-semibold">$3,400</span>. I&apos;d rather neither of us pay
          for that. I&apos;ll renew today at{" "}
          <span className="letter-highlight figure font-semibold text-pine-700">$2,070</span>.
        </p>
        <p className="mt-3">
          Sincerely,
          <br />
          <span className="redacted">J. Rivera</span>
        </p>
      </div>
      <div className="mt-5 border-t border-ink/10 pt-3">
        <p className="figure text-[10px] tracking-[0.18em] text-ink/35 uppercase">
          Renewal counter-offer · prepared from submarket data
        </p>
      </div>
    </div>
  );
}
