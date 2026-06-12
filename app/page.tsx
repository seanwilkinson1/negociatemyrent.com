import Footer from "@/components/Footer";
import TrackView from "@/components/TrackView";
import HeroLetter from "@/components/paper/HeroLetter";
import Ledger from "@/components/paper/Ledger";
import { CTALink, Card, Eyebrow, GuaranteeBox, Headline, Section } from "@/components/ui";
import { totalVerifiedSavings } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function LandingPage() {
  const savings = await totalVerifiedSavings();

  return (
    <main>
      <TrackView event="landing_view" />

      {/* 1 — HERO */}
      <section className="bg-ink px-5 pt-16 pb-14 text-paper sm:pt-24 sm:pb-20">
        <div className="mx-auto grid w-full max-w-5xl items-center gap-12 lg:grid-cols-2">
          <div>
            <Eyebrow>NegotiateMyRent</Eyebrow>
            <h1 className="font-display text-4xl leading-[1.08] font-medium text-paper sm:text-6xl">
              That renewal number isn&apos;t a price. It&apos;s an opening offer.
            </h1>
            <p className="mt-6 max-w-prose text-lg leading-relaxed text-paper/75">
              We come from the multifamily industry — we&apos;ve set these numbers ourselves. Now
              we build your counter: a negotiation letter backed by every comp, concession, and
              vacancy cost in your landlord&apos;s submarket.{" "}
              <span className="figure font-semibold text-paper">$149.</span>{" "}
              If they don&apos;t cut the increase by at least 25%, you pay nothing.
            </p>
            <div className="mt-9">
              <CTALink href="/check">Check my leverage — free</CTALink>
              <p className="mt-3 text-sm text-paper/55">
                60 seconds. No card. We&apos;ll tell you honestly if it&apos;s not worth fighting.
              </p>
            </div>
          </div>
          <div className="hidden lg:block">
            <HeroLetter />
          </div>
        </div>
      </section>

      {/* CREDIBILITY STRIP */}
      <section className="border-b border-ink/10 bg-paper-dark px-5 py-6">
        <p className="mx-auto max-w-3xl text-center text-[15px] leading-relaxed text-ink/80">
          Built by multifamily real estate people. We&apos;ve underwritten these buildings, owned
          the units, and eaten the cost of every vacancy. We know the number your manager can
          actually say yes to — because we used to set it.
        </p>
      </section>

      {/* 2 — PROBLEM */}
      <Section tone="paper">
        <Eyebrow>How renewal pricing actually works</Eyebrow>
        <Headline>Your manager has a renewal quota. Your letter came from software.</Headline>
        <div className="mt-8 space-y-6 text-lg leading-relaxed text-ink/80">
          <p>
            Renewal increases aren&apos;t personal and they aren&apos;t precise. A revenue system
            spits out a number, a property manager sends it to a few hundred tenants, and the
            building bets that almost nobody pushes back. Most people sign. The model counts on
            it.
          </p>
          <p>
            Here&apos;s what the model doesn&apos;t put in the letter: a vacant unit is the worst
            thing that can happen to your manager&apos;s quarter. Turnover typically runs{" "}
            <span className="figure font-semibold">$2,000–$4,000</span> per unit — lost rent
            while it sits, make-ready, listing, leasing commission. They are measured on
            occupancy and renewal rate. You leaving is a line item they answer for.
          </p>
          <p className="font-display text-2xl leading-snug font-medium text-ink">
            That&apos;s not cruelty — that&apos;s your leverage. You just need it in writing,
            with the numbers attached.
          </p>
        </div>
      </Section>

      {/* 3 — OFFER STACK (ledger) */}
      <Section tone="white">
        <Eyebrow>The Renewal Counter-Offer Kit</Eyebrow>
        <Headline>Everything your manager hopes you never put in writing.</Headline>
        <div className="mt-9">
          <Ledger
            lines={[
              {
                label: "A negotiation letter written for your exact unit, your exact manager",
                sublabel: "In your voice, from our data. Delivered in 24 hours, human-reviewed.",
                figure: "$500",
                tone: "struck",
              },
              {
                label: "Market Leverage Report",
                sublabel:
                  "Every comp, every active concession, days-on-market — the file your manager hopes you never see.",
                figure: "$200",
                tone: "struck",
              },
              {
                label: "The Vacancy Math",
                sublabel: "What losing you actually costs them, in dollars.",
                figure: "$100",
                tone: "struck",
              },
              {
                label: "Send Playbook",
                sublabel: "Who to send it to, when, and how to follow up.",
                figure: "$50",
                tone: "struck",
              },
            ]}
            total={{ label: "Today", figure: "$149", tone: "pine" }}
          />
        </div>
        <div className="mt-7 text-center">
          <CTALink href="/check">Check my leverage — free</CTALink>
        </div>
      </Section>

      {/* 4 — GUARANTEE */}
      <Section tone="paper">
        <GuaranteeBox />
      </Section>

      {/* 5 — HOW WE KNOW (the three pillars) */}
      <Section tone="dark">
        <Eyebrow>How we know</Eyebrow>
        <Headline className="text-paper">We switched sides. The models came with us.</Headline>
        <div className="mt-10 grid gap-8 sm:grid-cols-3">
          {[
            {
              t: "We've set these numbers.",
              d: "Renewal increases aren't personal and they aren't precise. They come from revenue software and a manager's renewal quota. We've sat in those meetings. There is almost always room — we know where it is.",
            },
            {
              t: "We pull what they pull.",
              d: "Comps, days on market, active concessions, submarket trends — the same data their pricing tools use. The difference: we hand it to you.",
            },
            {
              t: "We ask for what they can approve.",
              d: "A flat renewal. A smaller bump with a longer term. Waived fees, free parking, a free month. Managers have a menu of yeses that don't require calling corporate. Your letter orders off that menu.",
            },
          ].map((p) => (
            <div key={p.t}>
              <p className="font-display text-xl font-medium text-paper">{p.t}</p>
              <p className="mt-2.5 text-[15px] leading-relaxed text-paper/65">{p.d}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* 6 — HOW IT WORKS */}
      <Section tone="white">
        <Eyebrow>The process</Eyebrow>
        <Headline>Three steps. One send.</Headline>
        <ol className="mt-9 space-y-7">
          {[
            {
              t: "Run your numbers — free",
              d: "ZIP, current rent, the proposed increase. We score your position against live submarket data and tell you straight if the fight isn't worth $149.",
            },
            {
              t: "We build the kit in 24 hours",
              d: "Letter, comp file, concession intel, vacancy math. A human who has priced renewals reviews every kit before it ships.",
            },
            {
              t: "You hit send",
              d: "The letter is from you. We're invisible. Your manager reads a tenant who somehow knows exactly what their quarter looks like.",
            },
          ].map((step, i) => (
            <li key={step.t} className="flex gap-5">
              <span className="figure flex h-9 w-9 shrink-0 items-center justify-center rounded border border-ink/20 text-sm font-bold">
                {i + 1}
              </span>
              <div>
                <p className="font-display text-xl font-medium">{step.t}</p>
                <p className="mt-1 text-ink/70">{step.d}</p>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      {/* 7 — CASE STUDY + RESULTS TRACKER */}
      <Section tone="tint">
        <Eyebrow>The founding letter</Eyebrow>
        <Headline>$270 became $70. Then it became a company.</Headline>
        <div className="mt-8">
          <Ledger
            lines={[
              { label: "The renewal letter said", sublabel: "a 13% increase, “market adjustment”", figure: "+$270/mo", tone: "clay" },
              { label: "After one letter", sublabel: "comps, concessions, vacancy math — four days by email", figure: "+$70/mo", tone: "pine" },
            ]}
            total={{ label: "Stayed in the renter's pocket", figure: "$2,400/yr", tone: "pine" }}
          />
        </div>
        <p className="mt-6 text-ink/70">
          No phone calls. No confrontation. One letter from someone who knew what the building
          was staring at: a turnover in a soft submarket. The manager came back in four days.
        </p>
        <Card className="paper mt-8 border-0 text-center">
          <p className="figure text-xs tracking-[0.18em] text-ink/45 uppercase">
            Verified renter savings to date
          </p>
          <p className="figure mt-2 text-5xl font-bold text-pine-700">
            ${(savings + 2400).toLocaleString()}
            <span className="text-2xl text-ink/40">/yr</span>
          </p>
          <p className="mt-2 text-sm text-ink/50">
            Updated as customers forward final offers. Real numbers only — that&apos;s the whole
            point of this company.
          </p>
        </Card>
      </Section>

      {/* 8 — FAQ */}
      <Section tone="white">
        <Eyebrow>Fair questions</Eyebrow>
        <Headline>Asked and answered.</Headline>
        <div className="mt-8 space-y-3">
          {[
            {
              q: "Do you actually know my building's occupancy?",
              a: "No one outside your management company sees their books — anyone who claims otherwise is selling you something. What we see: every comparable unit on the market near you, how long they've been sitting, and what they're giving away to fill them. When the buildings around you are offering six free weeks, your manager's position is weaker than their letter sounds. That's the read we give you.",
            },
            {
              q: "Who's behind this?",
              a: "People from multifamily real estate — we've underwritten apartment deals, owned rentals, and paid for vacancies out of our own pockets. The company started when one of us got a $270/mo renewal increase, ran the same analysis we'd run on an acquisition, and sent a letter. The increase became $70. We've been building that letter for other renters since.",
            },
            {
              q: "Is this legal advice?",
              a: "No. We're a research and writing service, not a law firm. Your letter makes a pure market case — comps, concessions, turnover economics. No statutes, no threats. That's deliberate: it's also what works on a person with a renewal quota.",
            },
            {
              q: "What if my landlord says no?",
              a: "Then you pay nothing. If the proposed increase isn't cut by at least 25%, forward us their final written offer within 45 days and we refund the full $149.",
            },
            {
              q: "Will my manager know I used a service?",
              a: "No. The letter is written in your voice and sent from your email. We're never mentioned. What they see is a tenant who did the homework.",
            },
            {
              q: "What about rent-controlled units?",
              a: "If your ZIP is in a rent-regulated area, we flag it during the free check. Our materials argue market position only — local tenant resources may get you further, and we say so plainly.",
            },
          ].map((f) => (
            <details
              key={f.q}
              className="group rounded border border-ink/10 bg-white p-5 open:bg-paper"
            >
              <summary className="cursor-pointer list-none font-semibold">
                <span className="flex items-center justify-between gap-4">
                  {f.q}
                  <span className="figure text-ink/30 transition-transform group-open:rotate-45">+</span>
                </span>
              </summary>
              <p className="mt-3 leading-relaxed text-ink/70">{f.a}</p>
            </details>
          ))}
        </div>
      </Section>

      {/* 9 — FINAL CTA */}
      <Section tone="dark" className="text-center">
        <Headline className="text-paper">
          Every month you don&apos;t counter is money you hand back.
        </Headline>
        <p className="mx-auto mt-4 max-w-prose text-lg text-paper/70">
          Sixty seconds tells you exactly how much room is in that letter.
        </p>
        <div className="mt-8">
          <CTALink href="/check">Check my leverage — free</CTALink>
        </div>
      </Section>

      <Footer />
    </main>
  );
}
