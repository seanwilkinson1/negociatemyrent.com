import Footer from "@/components/Footer";
import { Eyebrow, Headline, Section } from "@/components/ui";

export default function GuaranteeTermsPage() {
  return (
    <main className="flex min-h-screen flex-col">
      <Section tone="cream" className="flex-1">
        <Eyebrow>Legal</Eyebrow>
        <Headline as="h1">The 25% Guarantee — Terms</Headline>
        <div className="prose-pine mt-8 max-w-prose space-y-5 text-ink/80">
          <p className="font-semibold text-ink">
            If your landlord doesn&apos;t reduce the proposed increase by at least 25%, we refund
            every penny. Just forward us their final written offer within 45 days.
          </p>
          <p>The precise terms behind that sentence:</p>
          <ol className="list-decimal space-y-3 pl-5">
            <li>
              <strong>The 25% threshold.</strong> The guarantee is met when the final increase is
              reduced by at least 25% measured against the proposed increase that was in writing
              at the time of your purchase. Example: proposed increase of $200/mo → the guarantee
              is satisfied if your final increase is $150/mo or less. If the final increase is
              more than 75% of the proposed increase, you qualify for a full refund of the
              Renewal Counter-Offer Kit price ($149).
            </li>
            <li>
              <strong>45-day window.</strong> Claims must be submitted within 45 days of kit
              delivery, with your landlord&apos;s final written offer (letter, email, or portal
              screenshot).
            </li>
            <li>
              <strong>You sent the letter.</strong> The letter must have been sent to your
              landlord or property manager substantially as delivered (your own light edits are
              fine).
            </li>
            <li>
              <strong>One claim per order.</strong> Each Kit order is eligible for one guarantee
              claim.
            </li>
            <li>
              <strong>What&apos;s covered.</strong> The guarantee covers the $149 Kit price. The
              $39 Landlord Response Scripts, the $149 We Handle the Back-and-Forth upgrade, the
              $69/yr Renewal Radar subscription, and the $49 DIY Kit are not covered by the
              guarantee. The DIY Kit explicitly carries no guarantee.
            </li>
            <li>
              <strong>Refund method.</strong> Approved refunds are issued to the original payment
              method, typically within 5–10 business days.
            </li>
          </ol>
          <p>
            To file a claim, use the{" "}
            <a href="/guarantee-claim" className="underline underline-offset-2">
              guarantee claim form
            </a>
            . We review every claim within 3 business days.
          </p>
          <p className="text-sm text-ink/60">
            NegotiateMyRent is a research and writing service. We are not a law firm, do not
            provide legal advice, and do not represent you in any negotiation. Outcomes depend on
            your landlord and market conditions; the guarantee exists precisely because we
            can&apos;t promise a specific outcome.
          </p>
        </div>
      </Section>
      <Footer />
    </main>
  );
}
