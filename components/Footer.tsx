import Link from "next/link";

/** Footer-only legal links — nothing here should leak people out of the funnel. */
export default function Footer() {
  return (
    <footer className="mt-auto bg-pine-950 px-5 py-10 text-pine-200">
      <div className="mx-auto flex max-w-3xl flex-col gap-4 text-sm">
        <p className="font-display text-lg text-white">NegotiateMyRent</p>
        <p className="max-w-prose text-pine-300">
          We prepare negotiation materials. We are not a law firm, we do not give legal advice,
          and we never contact your landlord — you always send the letter yourself.
        </p>
        <nav className="flex flex-wrap gap-x-6 gap-y-2 pt-2">
          <Link href="/negotiate-rent" className="hover:text-white">City Guides</Link>
          <Link href="/terms" className="hover:text-white">Terms</Link>
          <Link href="/privacy" className="hover:text-white">Privacy</Link>
          <Link href="/guarantee-terms" className="hover:text-white">Guarantee Terms</Link>
          <Link href="/guarantee-claim" className="hover:text-white">File a Guarantee Claim</Link>
        </nav>
        <p className="pt-2 text-xs text-pine-400">
          © {new Date().getFullYear()} NegotiateMyRent. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
