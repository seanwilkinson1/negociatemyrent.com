import Footer from "@/components/Footer";
import { CTALink, Card, Eyebrow, Headline, Section } from "@/components/ui";
import CopyButton from "@/components/CopyButton";

const TEMPLATE = `Dear [Landlord/Property Manager name],

Thank you for sending over my lease renewal for [unit/address]. I've enjoyed living here for [X years/months], and I'd like to stay.

I was surprised to see the proposed increase to $[proposed rent]. I've been looking at comparable units nearby, and similar [size/type] units are currently listing for $[comp rent range] — several with move-in specials. Given that, the proposed number is above what the market is asking right now.

As a tenant, I pay on time, take care of the unit, and don't generate turnover costs — no vacancy, no cleaning and repainting, no listing fees, no leasing commission. Keeping a reliable tenant is worth real money, and I'd like to find a number that reflects that.

I'd be glad to renew at $[your counter — e.g., current rent + a modest increase]. If we can agree on that, I'm ready to sign right away.

Could you let me know by [date, ~1 week out]? I'd genuinely prefer to stay rather than start a move, but I do need the numbers to make sense.

Thank you for considering this — I appreciate it.

Best regards,
[Your name]
[Unit number]`;

export default function TemplatePage() {
  return (
    <main className="flex min-h-screen flex-col">
      <Section tone="cream" className="flex-1">
        <Eyebrow>Free · no strings</Eyebrow>
        <Headline as="h1">The free renewal negotiation template</Headline>
        <p className="mt-3 max-w-prose text-lg text-ink/70">
          A solid, polite, business-first letter. Fill in the brackets, send it from your own
          email, and give them about a week to respond.
        </p>

        <Card className="mt-8">
          <pre className="font-sans text-[15px] leading-relaxed whitespace-pre-wrap text-ink/90">
            {TEMPLATE}
          </pre>
          <div className="mt-6">
            <CopyButton text={TEMPLATE} />
          </div>
        </Card>

        <div className="mt-10 rounded-2xl bg-pine-950 p-6 text-white sm:p-8">
          <p className="font-display text-2xl font-semibold">
            Facing a bigger increase? Generic won&apos;t cut it.
          </p>
          <p className="mt-2 text-pine-200">
            The paid Kit replaces every bracket with real data: named comps, actual asking rents,
            active concessions near you, and the vacancy math for your exact building — backed by
            the 25% guarantee.
          </p>
          <div className="mt-6">
            <CTALink href="/check">Check My Leverage — Free</CTALink>
          </div>
        </div>
      </Section>
      <Footer />
    </main>
  );
}
