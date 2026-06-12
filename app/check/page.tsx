import Footer from "@/components/Footer";
import CheckForm from "@/components/CheckForm";
import { Eyebrow, Headline } from "@/components/ui";

export default function CheckPage() {
  return (
    <main className="flex min-h-screen flex-col">
      <div className="mx-auto w-full max-w-xl flex-1 px-5 py-14 sm:py-20">
        <Eyebrow>Free · 60 seconds · no card</Eyebrow>
        <Headline as="h1">The Rent Increase Reality Check</Headline>
        <p className="mt-3 text-lg text-ink/70">
          Your ZIP, your rent, their number. We run it against live submarket data and tell you exactly how much room is in that letter.
        </p>
        <div className="mt-10">
          <CheckForm />
        </div>
      </div>
      <Footer />
    </main>
  );
}
