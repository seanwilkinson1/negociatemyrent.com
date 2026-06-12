import type { Metadata } from "next";
import { Geist, Fraunces } from "next/font/google";
import "./globals.css";
import AttributionCapture from "@/components/AttributionCapture";
import TrackingScripts from "@/components/TrackingScripts";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  axes: ["opsz"],
});

export const metadata: Metadata = {
  title: "NegotiateMyRent — Fight your rent increase with one letter",
  description:
    "Your landlord has a pricing team. Now you do too. A custom, data-backed negotiation letter for your lease renewal — backed by a 25% reduction guarantee.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${fraunces.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <AttributionCapture />
        <TrackingScripts />
        {children}
      </body>
    </html>
  );
}
