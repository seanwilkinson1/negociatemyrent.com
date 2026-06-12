import Footer from "@/components/Footer";
import TrackView from "@/components/TrackView";
import { CTALink, Card, Eyebrow, GuaranteeBox, Headline, Section } from "@/components/ui";
import { totalVerifiedSavings } from "@/lib/db";

export const dynamic = "force-dynamic";

const STACK = [
  {
    name: "Custom negotiation letter for your exact property",
    desc: "Written for your building, your numbers, your landlord type — in your voice, ready to send.",
    value: 500,
  },
  {
    name: "Market Leverage Report",
    desc: "Named comparable units, their asking rents, and active concession offers near you.",
    value: 200,
  },
  {
    name: "Vacancy Math Breakdown",
    desc: "What it costs your landlord if you walk — the number that changes the conversation.",
    value: 100,
  },
  {
    name: "Send Playbook",
    desc: "Exactly when to send, how to send, and who to send it to.",
    value: 50,
  },
];

export default async function LandingPage() {
  const savings = await totalVerifiedSavings();

  return (
    <main>
      <TrackView event="landing_view" />

      {/* 1 — HERO */}
      <Section tone="dark" className="pt-20 sm:pt-28">
        <Eyebrow>NegotiateMyRent</Eyebrow>
        <Headline as="h1" className="text-4xl text-white sm:text-6xl">
          Your landlord just raised your rent. One letter can fight back.
        </Headline>
        <p className="mt-6 max-w-prose text-lg leading-relaxed text-pine-200">
          Your landlord has a pricing team. Now you do too. We turned a real{" "}
          <strong className="text-cash-400">$270/mo increase into $70</strong> with one
          data-backed letter — <strong className="text-cash-400">$2,400 a year saved</strong>.
          Now we build that letter for renters everywhere.
        </p>
        <div className="mt-10">
          <CTALink href="/check">Check My Leverage — Free</CTALink>
          <p className="mt-3 text-sm text-pine-300">
            60 seconds. No card. See exactly how much room you have to push back.
          </p>
        </div>
      </Section>

      {/* 2 — PROBLEM */}
      <Section tone="cream">
        <Eyebrow>The part they don&apos;t put in the renewal letter</Eyebrow>
        <Headline>Landlords bet you won&apos;t push back. Most renters prove them right.</Headline>
        <div className="mt-8 space-y-6 text-lg leading-relaxed text-ink/80">
          <p>
            That renewal increase isn&apos;t a price. It&apos;s an <em>opening offer</em> — written
            by someone whose job is to maximize revenue, sent to thousands of tenants, expecting
            almost no one to reply with anything but a signature.
          </p>
          <p>
            Here&apos;s what they know and you don&apos;t: if you leave, the unit sits empty.
            Turnover costs a landlord{" "}
            <strong className="text-pine-700">$2,000–$4,000 per move-out</strong> — lost rent,
            cleaning, repainting, listing fees, leasing commissions. A tenant who pays on time and
            doesn&apos;t trash the place is worth protecting.
          </p>
          <p className="font-display text-2xl font-semibold text-ink">
            That gap between what they ask and what they&apos;d accept? That&apos;s your leverage.
            You just need it in writing, with numbers.
          </p>
        </div>
      </Section>

      {/* 3 — OFFER STACK */}
      <Section tone="white">
        <Eyebrow>The Renewal Counter-Offer Kit</Eyebrow>
        <Headline>Everything you need to counter like a pro — in 24 hours.</Headline>
        <div className="mt-10 overflow-hidden rounded-2xl border border-pine-100">
          {STACK.map((item) => (
            <div
              key={item.name}
              className="flex items-start justify-between gap-4 border-b border-pine-100 bg-white p-5 last:border-b-0 sm:p-6"
            >
              <div>
                <p className="font-semibold">{item.name}</p>
                <p className="mt-1 text-sm text-ink/60">{item.desc}</p>
              </div>
              <p className="shrink-0 font-display text-lg text-ink/40">${item.value}</p>
            </div>
          ))}
          <div className="flex items-center justify-between bg-pine-950 p-5 text-white sm:p-6">
            <div>
              <p className="text-sm text-pine-300 line-through">Total value $850+</p>
              <p className="font-display text-2xl font-semibold">
                Today: <span className="text-cash-400">$149</span>
              </p>
            </div>
            <CTALink href="/check" className="!px-6 !py-3 !text-base">
              Start Free Check
            </CTALink>
          </div>
        </div>
      </Section>

      {/* 4 — GUARANTEE */}
      <Section tone="cream">
        <GuaranteeBox />
      </Section>

      {/* 5 — HOW IT WORKS */}
      <Section tone="white">
        <Eyebrow>How it works</Eyebrow>
        <Headline>Three steps. One send. Real money.</Headline>
        <ol className="mt-10 space-y-8">
          {[
            {
              t: "Check your leverage — free",
              d: "Tell us your ZIP, current rent, and the proposed increase. We score your negotiating position against live market data.",
            },
            {
              t: "We build your kit in 24 hours",
              d: "Custom letter, comp report, concession intel, vacancy math. A human reviews every kit before it ships.",
            },
            {
              t: "You hit send",
              d: "The letter is from you — we're invisible. Follow the Send Playbook and let the numbers do the talking.",
            },
          ].map((step, i) => (
            <li key={step.t} className="flex gap-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-pine-700 font-display text-lg font-semibold text-white">
                {i + 1}
              </span>
              <div>
                <p className="font-display text-xl font-semibold">{step.t}</p>
                <p className="mt-1 text-ink/70">{step.d}</p>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      {/* 6 — CASE STUDY + RESULTS TRACKER */}
      <Section tone="tint">
        <Eyebrow>The founding story</Eyebrow>
        <Headline>The letter that started this company.</Headline>
        <Card className="mt-8">
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="rounded-xl bg-red-50 p-5">
              <p className="text-sm font-semibold tracking-wide text-red-700 uppercase">
                The renewal letter said
              </p>
              <p className="mt-2 font-display text-4xl font-semibold text-red-700">+$270/mo</p>
              <p className="mt-1 text-sm text-ink/60">a 13% increase, &quot;market adjustment&quot;</p>
            </div>
            <div className="rounded-xl bg-pine-50 p-5">
              <p className="text-sm font-semibold tracking-wide text-pine-700 uppercase">
                After one letter
              </p>
              <p className="mt-2 font-display text-4xl font-semibold text-pine-700">+$70/mo</p>
              <p className="mt-1 text-sm text-ink/60">$2,400/yr stayed in the renter&apos;s pocket</p>
            </div>
          </div>
          <p className="mt-6 text-ink/70">
            No lawyer. No phone calls. No confrontation. One letter with comps, concessions, and
            vacancy math — sent by email, answered in four days.
          </p>
          {/* Placeholder: redacted letter screenshot */}
          <div className="mt-6 flex h-44 items-center justify-center rounded-xl border-2 border-dashed border-pine-200 text-sm text-ink/40">
            [ Redacted letter screenshot ]
          </div>
        </Card>
        <div className="mt-8 rounded-2xl bg-pine-950 p-6 text-center text-white sm:p-8">
          <p className="text-sm tracking-wide text-pine-300 uppercase">
            Verified renter savings so far
          </p>
          <p className="mt-2 font-display text-5xl font-semibold text-cash-400">
            ${(savings + 2400).toLocaleString()}
            <span className="text-2xl text-pine-300">/yr</span>
          </p>
          <p className="mt-2 text-sm text-pine-300">
            Updated as customers report their final renewal offers. No made-up numbers — ever.
          </p>
        </div>
      </Section>

      {/* 7 — FAQ */}
      <Section tone="white">
        <Eyebrow>Fair questions</Eyebrow>
        <Headline>Asked and answered.</Headline>
        <div className="mt-8 space-y-3">
          {[
            {
              q: "Is this legal advice?",
              a: "No. We're a research and writing service, not a law firm. Your letter makes a pure market-and-business case — comps, concessions, vacancy economics. No statutes, no legal claims, no threats. That's deliberate: it's also what works.",
            },
            {
              q: "What if my landlord says no?",
              a: "That's what the guarantee is for. If the proposed increase isn't reduced by at least 25%, forward us their final written offer within 45 days and we refund the full $149.",
            },
            {
              q: "How fast do I get my kit?",
              a: "Within 24 hours of completing your intake form. Every kit is reviewed by a human before delivery, and you'll see a countdown to your exact delivery time.",
            },
            {
              q: "Will my landlord know I used a service?",
              a: "No. The letter is written in your voice and sent from your email. NegotiateMyRent is never mentioned. We're invisible unless you choose otherwise.",
            },
            {
              q: "What about rent-controlled or rent-stabilized units?",
              a: "If your ZIP is in a rent-regulated area, we'll tell you during the free check. Our materials focus on market negotiation only — local tenant resources may get you further, and we'll say so honestly.",
            },
            {
              q: "Do you contact my landlord for me?",
              a: "Never. You always send the letter yourself. We prepare the materials; you stay in control of the relationship.",
            },
          ].map((f) => (
            <details
              key={f.q}
              className="group rounded-xl border border-pine-100 bg-white p-5 open:bg-pine-50"
            >
              <summary className="cursor-pointer list-none font-semibold marker:hidden">
                <span className="flex items-center justify-between gap-4">
                  {f.q}
                  <span className="text-pine-400 transition-transform group-open:rotate-45">+</span>
                </span>
              </summary>
              <p className="mt-3 text-ink/70">{f.a}</p>
            </details>
          ))}
        </div>
      </Section>

      {/* 8 — FINAL CTA */}
      <Section tone="dark" className="text-center">
        <Headline className="text-white">
          Every month you don&apos;t negotiate is money you&apos;re donating to your landlord.
        </Headline>
        <p className="mx-auto mt-4 max-w-prose text-lg text-pine-200">
          Find out in 60 seconds how much leverage you actually have. Free, no card, no spam.
        </p>
        <div className="mt-8">
          <CTALink href="/check">Check My Leverage — Free</CTALink>
        </div>
      </Section>

      <Footer />
    </main>
  );
}
