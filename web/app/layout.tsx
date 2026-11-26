import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const sans = Geist({ variable: "--font-sans", subsets: ["latin"] });
const mono = Geist_Mono({ variable: "--font-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "flightgap — was your flight really OK?",
  description: "Passenger-side flight stats. Was your cancellation really weather? Was your flight actually on time? See what you were owed and what you got.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable} h-full`}>
      <body className="min-h-full bg-zinc-50 text-zinc-900 font-sans antialiased flex flex-col">
        <header className="bg-white border-b border-zinc-200 px-8 md:px-16 py-5 flex items-center justify-center gap-10 text-base">
          <Link href="/" className="text-zinc-900 font-bold tracking-tight text-lg">flightgap</Link>
          <nav className="flex gap-8 text-zinc-500">
            <Link href="/lookup" className="hover:text-zinc-900 transition-colors">check a flight</Link>
            <Link href="/padding" className="hover:text-zinc-900 transition-colors">padded schedules</Link>
            <Link href="/reports" className="hover:text-zinc-900 transition-colors">what you were owed</Link>
          </nav>
        </header>
        <main className="flex-1 px-8 md:px-16 py-16 max-w-5xl mx-auto w-full">
          {children}
        </main>
      </body>
    </html>
  );
}
