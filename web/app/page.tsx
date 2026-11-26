"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const CARRIERS = [
  { code: "AA", name: "American Airlines" },
  { code: "DL", name: "Delta Air Lines" },
  { code: "UA", name: "United Airlines" },
  { code: "WN", name: "Southwest Airlines" },
  { code: "B6", name: "JetBlue Airways" },
  { code: "AS", name: "Alaska Airlines" },
  { code: "NK", name: "Spirit Airlines" },
  { code: "F9", name: "Frontier Airlines" },
  { code: "G4", name: "Allegiant Air" },
  { code: "SY", name: "Sun Country Airlines" },
];

export default function HomePage() {
  const router = useRouter();
  const [carrier, setCarrier] = useState("UA");
  const [flightNum, setFlightNum] = useState("1546");
  const [date, setDate] = useState("2024-05-01");

  function search(e: React.FormEvent) {
    e.preventDefault();
    if (!carrier || !flightNum || !date) return;
    router.push(`/lookup?carrier=${carrier}&flight=${flightNum}&date=${date}`);
  }

  return (
    <div className="flex flex-col items-center text-center space-y-16 py-8">

      {/* Hero */}
      <div className="space-y-4 max-w-2xl">
        <h1 className="text-5xl font-bold tracking-tight leading-tight text-zinc-900">
          Did your flight not go as expected?
        </h1>
        <p className="text-2xl text-zinc-500">
          Check what really happened.
        </p>
      </div>

      {/* Search form */}
      <form onSubmit={search} className="bg-white border border-zinc-200 rounded-2xl p-8 shadow-sm space-y-6 w-full max-w-2xl">
        <div className="flex flex-col sm:flex-row gap-4 items-end justify-center">
          <label className="flex flex-col gap-2 text-sm text-zinc-500 text-left w-full sm:w-auto">
            Airline
            <select
              value={carrier}
              onChange={(e) => setCarrier(e.target.value)}
              className="bg-white border border-zinc-300 rounded-xl px-4 py-3 text-base text-zinc-900 focus:outline-none focus:border-zinc-500 focus:ring-2 focus:ring-zinc-100 w-full sm:w-56"
            >
              {CARRIERS.map((c) => (
                <option key={c.code} value={c.code}>{c.name}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-2 text-sm text-zinc-500 text-left w-full sm:w-auto">
            Flight number
            <input
              type="number"
              value={flightNum}
              onChange={(e) => setFlightNum(e.target.value)}
              placeholder="1546"
              className="bg-white border border-zinc-300 rounded-xl px-4 py-3 text-base text-zinc-900 font-mono focus:outline-none focus:border-zinc-500 focus:ring-2 focus:ring-zinc-100 w-full sm:w-36"
              required
            />
          </label>
          <label className="flex flex-col gap-2 text-sm text-zinc-500 text-left w-full sm:w-auto">
            Date
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="bg-white border border-zinc-300 rounded-xl px-4 py-3 text-base text-zinc-900 focus:outline-none focus:border-zinc-500 focus:ring-2 focus:ring-zinc-100 w-full"
              required
            />
          </label>
        </div>
        <button
          type="submit"
          className="w-full px-6 py-4 bg-zinc-900 text-white rounded-xl text-lg font-semibold hover:bg-zinc-700 transition-colors"
        >
          Check flight →
        </button>
        <p className="text-sm text-zinc-400">
          Pre-filled with an example — United 1546, May 1 2024. Change it to your flight.
        </p>
      </form>

      {/* Three cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 w-full max-w-3xl">
        <Link
          href="/lookup"
          className="group block bg-white border border-zinc-200 hover:border-zinc-400 hover:shadow-sm rounded-2xl p-6 space-y-2 transition-all text-left"
        >
          <p className="text-zinc-900 font-semibold text-base group-hover:text-zinc-700 transition-colors">
            Was my cancellation really weather?
          </p>
          <p className="text-zinc-500 text-sm leading-relaxed">
            See what other airlines reported at the same airports that day.
          </p>
        </Link>

        <Link
          href="/padding"
          className="group block bg-white border border-zinc-200 hover:border-zinc-400 hover:shadow-sm rounded-2xl p-6 space-y-2 transition-all text-left"
        >
          <p className="text-zinc-900 font-semibold text-base group-hover:text-zinc-700 transition-colors">
            Was my flight actually on time?
          </p>
          <p className="text-zinc-500 text-sm leading-relaxed">
            Airlines pad schedules so late flights still count as on time.
          </p>
        </Link>

        <Link
          href="/reports"
          className="group block bg-white border border-zinc-200 hover:border-zinc-400 hover:shadow-sm rounded-2xl p-6 space-y-2 transition-all text-left"
        >
          <p className="text-zinc-900 font-semibold text-base group-hover:text-zinc-700 transition-colors">
            What was I actually owed?
          </p>
          <p className="text-zinc-500 text-sm leading-relaxed">
            See what real passengers were owed vs. what they got.
          </p>
        </Link>
      </div>

    </div>
  );
}
