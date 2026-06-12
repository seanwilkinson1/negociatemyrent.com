import Footer from "@/components/Footer";
import { Eyebrow, Headline, Section } from "@/components/ui";

export default function PrivacyPage() {
  return (
    <main className="flex min-h-screen flex-col">
      <Section tone="cream" className="flex-1">
        <Eyebrow>Legal</Eyebrow>
        <Headline as="h1">Privacy Policy</Headline>
        <div className="mt-8 max-w-prose space-y-5 text-ink/80">
          <p>
            We collect only what we need to build your kit and run our service. Plain-English
            summary first, details below.
          </p>
          <ul className="list-disc space-y-2 pl-5">
            <li>We never sell your data.</li>
            <li>Your landlord is never contacted by us — ever.</li>
            <li>Your letter and report are visible only to you and our review team.</li>
          </ul>
          <h2 className="font-display text-xl font-semibold text-ink">What we collect</h2>
          <p>
            Lead info (email, ZIP, rent figures) when you run the free Reality Check. Order and
            payment info (handled by Stripe — we never see your card number). Intake details
            (name, address, lease terms, optional renewal-letter upload) when you buy a Kit.
            Funnel analytics events (page views, purchases) tied to an anonymous session ID.
          </p>
          <h2 className="font-display text-xl font-semibold text-ink">How we use it</h2>
          <p>
            To build your kit (including sending property details to our market-data and AI
            providers), to deliver emails about your order, and — if you came through the free
            check — a short email sequence you can unsubscribe from with one click.
          </p>
          <h2 className="font-display text-xl font-semibold text-ink">Processors we use</h2>
          <p>
            Stripe (payments), Supabase (database and file storage), Resend (email), Anthropic
            (letter drafting), RentCast (market data). Each receives only what it needs.
          </p>
          <h2 className="font-display text-xl font-semibold text-ink">Your rights</h2>
          <p>
            Email support@negotiatemyrent.com to access, correct, or delete your data at any
            time.
          </p>
          <p className="text-sm text-ink/50">Last updated: June 2026</p>
        </div>
      </Section>
      <Footer />
    </main>
  );
}
