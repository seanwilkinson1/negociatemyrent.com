import Footer from "@/components/Footer";
import { Eyebrow, Headline, Section } from "@/components/ui";

export default function TermsPage() {
  return (
    <main className="flex min-h-screen flex-col">
      <Section tone="cream" className="flex-1">
        <Eyebrow>Legal</Eyebrow>
        <Headline as="h1">Terms of Service</Headline>
        <div className="mt-8 max-w-prose space-y-5 text-ink/80">
          <p>
            Welcome to NegotiateMyRent (&quot;we,&quot; &quot;us&quot;). By using this site and
            purchasing our products, you agree to these terms.
          </p>
          <h2 className="font-display text-xl font-semibold text-ink">What we are (and aren&apos;t)</h2>
          <p>
            We are a research and writing service. We prepare negotiation materials — letters,
            market reports, and playbooks — that you choose whether and how to use. We are{" "}
            <strong>not</strong> a law firm, we do not provide legal advice, and nothing we
            deliver constitutes legal advice. We never contact your landlord or represent you in
            any negotiation; you always send communications yourself.
          </p>
          <h2 className="font-display text-xl font-semibold text-ink">Scope</h2>
          <p>
            Our products cover lease <strong>renewals</strong> only. We make no promises about
            new-lease negotiations, and our materials are built for renewal situations.
          </p>
          <h2 className="font-display text-xl font-semibold text-ink">Your responsibilities</h2>
          <p>
            You confirm the information you give us (rent amounts, dates, property details) is
            accurate. Our research and letters are only as good as your inputs. You are
            responsible for reviewing the letter before sending it and for all communications
            with your landlord.
          </p>
          <h2 className="font-display text-xl font-semibold text-ink">No outcome promises</h2>
          <p>
            Negotiation outcomes depend on your landlord and your market. We do not and cannot
            guarantee a specific result. Our 25% Guarantee is a refund policy, not an outcome
            promise — see the{" "}
            <a href="/guarantee-terms" className="underline underline-offset-2">
              Guarantee Terms
            </a>
            .
          </p>
          <h2 className="font-display text-xl font-semibold text-ink">Payments and refunds</h2>
          <p>
            Payments are processed by Stripe. Refunds are governed by the Guarantee Terms.
            Renewal Radar subscriptions renew annually and can be canceled anytime before
            renewal by contacting us.
          </p>
          <h2 className="font-display text-xl font-semibold text-ink">Limitation of liability</h2>
          <p>
            To the maximum extent permitted by law, our total liability for any claim arising
            from our services is limited to the amount you paid us. We are not liable for
            indirect or consequential damages, including outcomes of your lease negotiation.
          </p>
          <h2 className="font-display text-xl font-semibold text-ink">Contact</h2>
          <p>Questions? Email support@negotiatemyrent.com.</p>
          <p className="text-sm text-ink/50">Last updated: June 2026</p>
        </div>
      </Section>
      <Footer />
    </main>
  );
}
