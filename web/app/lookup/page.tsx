"use client";

import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

const API = "http://localhost:8000";

interface VerdictRule {
  text: string;
  positive: boolean | null;
}

interface Verdict {
  label: "Plausible" | "Questionable" | "Suspicious";
  rules: VerdictRule[];
}

interface FlightContext {
  carrier_flights: number;
  carrier_cancellations: number;
  carrier_cancellations_monthly_median: number;
  carrier_weather_cancellations: number;
  carrier_weather_cancellations_monthly_median: number;
  origin_weather_cancellations_all_airlines: number;
  dest_weather_cancellations_all_airlines: number;
  other_carrier_weather_cancellations_at_airports: number;
  times_ran_this_route_this_month: number;
}

interface Commitments {
  carrier: string;
  meal_voucher: boolean;
  hotel_overnight: boolean;
  ground_transport: boolean;
  rebook_other_airline: boolean;
  cash_or_miles: boolean;
  est_meal_value_usd: number | null;
  est_hotel_value_usd: number | null;
  source_url: string | null;
  verify_note: string | null;
}

interface Leg {
  carrier: string;
  flight_number: number;
  date: string;
  origin: string;
  dest: string;
  sched_dep: number | null;
  sched_elapsed_min: number | null;
  tail_number: string | null;
  cancelled: boolean;
  cancellation_code: string | null;
  cancellation_label: string | null;
  arr_delay_min: number | null;
  context: FlightContext;
  verdict: Verdict | null;
}

interface FlightResult {
  found: boolean;
  legs: Leg[];
}

function fmtTime(t: number | null) {
  if (t == null) return "—";
  const h = Math.floor(t / 100).toString().padStart(2, "0");
  const m = (t % 100).toString().padStart(2, "0");
  return `${h}:${m}`;
}

function isDisrupted(leg: Leg) {
  return leg.cancelled || (leg.arr_delay_min != null && leg.arr_delay_min >= 15);
}

function VerdictCard({ verdict, code, label }: { verdict: Verdict | null; code: string | null; label: string | null }) {
  const causeLine = code ? `${code} — ${label ?? "Unknown"}` : "—";

  const verdictColors = {
    Plausible: "border-emerald-200 bg-emerald-50",
    Questionable: "border-amber-200 bg-amber-50",
    Suspicious: "border-red-200 bg-red-50",
  };
  const verdictTextColors = {
    Plausible: "text-emerald-700",
    Questionable: "text-amber-700",
    Suspicious: "text-red-700",
  };

  const borderClass = verdict ? verdictColors[verdict.label] : "border-zinc-200 bg-zinc-50";
  const textClass = verdict ? verdictTextColors[verdict.label] : "text-zinc-500";

  return (
    <div className={`rounded-lg border p-4 space-y-3 ${borderClass}`}>
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm">
        <span className="text-zinc-600">
          Reported cause: <span className="text-zinc-900 font-medium font-mono">{causeLine}</span>
        </span>
        {verdict && (
          <span>
            Our check:{" "}
            <span className={`font-semibold ${textClass}`}>{verdict.label}</span>
          </span>
        )}
      </div>
      {verdict && (
        <ul className="space-y-1.5 text-xs text-zinc-600">
          {verdict.rules.map((r, i) => (
            <li key={i} className="flex gap-2">
              <span className="shrink-0 mt-0.5">
                {r.positive === true ? (
                  <span className="text-emerald-600">✓</span>
                ) : r.positive === false ? (
                  <span className="text-red-500">✗</span>
                ) : (
                  <span className="text-zinc-400">·</span>
                )}
              </span>
              <span>{r.text}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function CostCard({ code, carrier, commitments }: { code: string | null; carrier: string; commitments: Commitments | null }) {
  const controllable = code === "A";
  const isExtraordinary = code === "B" || code === "C" || code === "D";
  const codeNames: Record<string, string> = {
    A: "Carrier (controllable)",
    B: "Weather — not controllable",
    C: "National Air System — not controllable",
    D: "Security — not controllable",
  };

  const items: { label: string; value: boolean | null; note: string }[] = commitments
    ? [
        { label: "Meal voucher (3-hr+ controllable delay)", value: commitments.meal_voucher, note: commitments.est_meal_value_usd ? `est. $${commitments.est_meal_value_usd}` : "" },
        { label: "Hotel for overnight cancellation/delay", value: commitments.hotel_overnight, note: commitments.est_hotel_value_usd ? `est. $${commitments.est_hotel_value_usd}` : "" },
        { label: "Ground transport to/from hotel", value: commitments.ground_transport, note: "" },
        { label: "Rebook on another airline at no cost", value: commitments.rebook_other_airline, note: "" },
        { label: "Cash or flight credit if hotel unavailable", value: commitments.cash_or_miles, note: "" },
      ]
    : [];

  return (
    <div className="border border-zinc-200 bg-white rounded-lg p-4 space-y-3">
      <p className="text-xs text-zinc-400 uppercase tracking-wider">What this means for you</p>
      {isExtraordinary && (
        <p className="text-sm text-zinc-600">
          This was reported as <span className="text-zinc-900 font-medium">{codeNames[code!]}</span>.{" "}
          Airlines only have to provide meals, a hotel, and rebooking help when <em>they</em> caused the problem.
          With a weather excuse, they owe you nothing under current rules.
        </p>
      )}
      {controllable && (
        <p className="text-sm text-zinc-600">
          Since the airline caused this cancellation, {carrier}&apos;s own customer service commitments apply.
        </p>
      )}
      {commitments ? (
        <>
          <p className="text-xs text-zinc-400">
            {isExtraordinary
              ? `If the airline had caused it, ${carrier} would owe you:`
              : `${carrier} commits to:`}
          </p>
          <ul className="space-y-1.5 text-xs">
            {items.map((item, i) => (
              <li key={i} className="flex gap-2 items-start">
                <span className={`shrink-0 mt-0.5 ${item.value ? "text-emerald-600" : "text-zinc-300"}`}>
                  {item.value ? "✓" : "✗"}
                </span>
                <span className={item.value ? "text-zinc-700" : "text-zinc-400"}>
                  {item.label}
                  {item.note && <span className="text-zinc-400 ml-1">({item.note})</span>}
                </span>
              </li>
            ))}
          </ul>
          {commitments.source_url && (
            <p className="text-xs text-zinc-400">
              Source:{" "}
              <a href={commitments.source_url} target="_blank" rel="noopener noreferrer" className="underline hover:text-zinc-600 transition-colors">
                DOT Airline Customer Service Dashboard
              </a>
              {commitments.verify_note && <span> · {commitments.verify_note.split(".")[0]}.</span>}
            </p>
          )}
        </>
      ) : (
        <p className="text-xs text-zinc-400">No commitment data on file for {carrier}. Check the DOT Airline Customer Service Dashboard.</p>
      )}
    </div>
  );
}

function ContextRow({
  label,
  today,
  median,
  highlight,
}: {
  label: string;
  today: number | string;
  median?: number | null;
  highlight?: "red" | "amber" | "green";
}) {
  const valueClass =
    highlight === "red" ? "text-red-600" :
    highlight === "amber" ? "text-amber-600" :
    highlight === "green" ? "text-emerald-600" :
    "text-zinc-900";

  return (
    <div className="flex justify-between gap-4 text-sm">
      <span className="text-zinc-500">{label}</span>
      <span className={`${valueClass} tabular-nums font-mono`}>
        {typeof today === "number" ? today.toLocaleString() : today}
        {median != null && (
          <span className="text-zinc-400 ml-2 text-xs font-normal font-sans">
            (typical this month: {median % 1 === 0 ? median : median.toFixed(1)})
          </span>
        )}
      </span>
    </div>
  );
}

function LegCard({ leg, commitments }: { leg: Leg; commitments: Commitments | null }) {
  const ctx = leg.context;
  const disrupted = isDisrupted(leg);

  return (
    <div className="bg-white border border-zinc-200 rounded-xl p-5 space-y-4">
      {/* Header */}
      <div className="flex items-baseline gap-3 flex-wrap">
        <span className="text-xl font-semibold font-mono">{leg.carrier}{leg.flight_number}</span>
        <span className="text-zinc-700">{leg.origin} → {leg.dest}</span>
        <span className="text-zinc-400 text-sm">{leg.date}</span>
        {leg.cancelled ? (
          <span className="text-xs bg-red-50 text-red-600 border border-red-200 rounded-full px-2.5 py-0.5">
            CANCELLED
          </span>
        ) : leg.arr_delay_min != null && leg.arr_delay_min >= 60 ? (
          <span className="text-xs bg-amber-50 text-amber-700 border border-amber-200 rounded-full px-2.5 py-0.5">
            {leg.arr_delay_min} MIN LATE
          </span>
        ) : null}
      </div>

      {/* Verdict */}
      {disrupted && (leg.cancelled ? (
        <VerdictCard verdict={leg.verdict} code={leg.cancellation_code} label={leg.cancellation_label} />
      ) : leg.arr_delay_min != null && leg.arr_delay_min >= 60 ? (
        <div className="border border-amber-200 bg-amber-50 rounded-lg p-4 text-sm text-amber-800">
          Arrived <span className="font-semibold font-mono">{leg.arr_delay_min} min</span> late — we can show cancellation reasons but not delay breakdowns for this dataset.
        </div>
      ) : null)}

      {/* Flight basics */}
      <div className="space-y-1 text-sm">
        <div className="flex justify-between gap-4">
          <span className="text-zinc-500">Scheduled dep</span>
          <span className="text-zinc-900 font-mono">{fmtTime(leg.sched_dep)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-zinc-500">Scheduled time</span>
          <span className="text-zinc-900 font-mono">{leg.sched_elapsed_min != null ? `${leg.sched_elapsed_min} min` : "—"}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-zinc-500">Tail number</span>
          <span className={`font-mono ${leg.tail_number ? "text-zinc-900" : "text-zinc-400"}`}>{leg.tail_number ?? "(none assigned)"}</span>
        </div>
        {!leg.cancelled && (
          <div className="flex justify-between gap-4">
            <span className="text-zinc-500">Arrival delay</span>
            <span className={`font-mono ${
              leg.arr_delay_min != null && leg.arr_delay_min >= 60 ? "text-red-600" :
              leg.arr_delay_min != null && leg.arr_delay_min < 0 ? "text-emerald-600" :
              "text-zinc-900"
            }`}>
              {leg.arr_delay_min != null ? `${leg.arr_delay_min} min` : "—"}
            </span>
          </div>
        )}
      </div>

      {/* Context */}
      <div className="bg-zinc-50 rounded-lg p-4 space-y-1.5">
        <p className="text-zinc-400 text-xs uppercase tracking-wider mb-3">What else happened that day</p>
        <ContextRow label={`${leg.carrier} total flights`} today={ctx.carrier_flights} />
        <ContextRow
          label={`${leg.carrier} cancellations`}
          today={ctx.carrier_cancellations}
          median={ctx.carrier_cancellations_monthly_median}
        />
        <ContextRow
          label={`${leg.carrier} weather cancellations`}
          today={ctx.carrier_weather_cancellations}
          median={ctx.carrier_weather_cancellations_monthly_median}
          highlight={ctx.carrier_weather_cancellations === 0 ? undefined : ctx.other_carrier_weather_cancellations_at_airports === 0 ? "amber" : undefined}
        />
        <ContextRow
          label={`Other airlines' weather cancels at ${leg.origin} or ${leg.dest}`}
          today={ctx.other_carrier_weather_cancellations_at_airports}
          highlight={ctx.other_carrier_weather_cancellations_at_airports === 0 ? "amber" : "green"}
        />
        <ContextRow label={`Weather cancels at ${leg.origin} (all airlines)`} today={ctx.origin_weather_cancellations_all_airlines} />
        <ContextRow label={`Weather cancels at ${leg.dest} (all airlines)`} today={ctx.dest_weather_cancellations_all_airlines} />
        <ContextRow label="Times this route flew this month" today={ctx.times_ran_this_route_this_month} />
        <p className="text-zinc-400 text-xs pt-1">
          Numbers come from federal on-time data and may be revised over time.
        </p>
      </div>

      {/* Cost section */}
      {leg.cancelled && (
        <CostCard code={leg.cancellation_code} carrier={leg.carrier} commitments={commitments} />
      )}
    </div>
  );
}

function NormalLegRow({ leg }: { leg: Leg }) {
  return (
    <div className="flex items-center justify-between py-2 px-4 text-sm text-zinc-500 border-b border-zinc-100 last:border-0">
      <span className="font-mono">{leg.origin} → {leg.dest}  {fmtTime(leg.sched_dep)}</span>
      <span className={`font-mono ${leg.arr_delay_min != null && leg.arr_delay_min < 0 ? "text-emerald-600" : ""}`}>
        {leg.arr_delay_min != null ? `${leg.arr_delay_min > 0 ? "+" : ""}${leg.arr_delay_min} min` : "on time"}
      </span>
    </div>
  );
}

function LookupPageInner() {
  const searchParams = useSearchParams();
  const [date, setDate] = useState(searchParams.get("date") ?? "");
  const [carrier, setCarrier] = useState(searchParams.get("carrier") ?? "");
  const [flightNum, setFlightNum] = useState(searchParams.get("flight") ?? "");
  const [originFilter, setOriginFilter] = useState("");
  const [destFilter, setDestFilter] = useState("");
  const [result, setResult] = useState<FlightResult | null>(null);
  const [commitments, setCommitments] = useState<Commitments | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showNormal, setShowNormal] = useState(false);
  const autoSearched = useRef(false);

  async function doLookup(d: string, c: string, f: string, origin = "", dest = "") {
    setLoading(true);
    setError(null);
    setResult(null);
    setCommitments(null);
    setShowNormal(false);
    try {
      let url = `${API}/api/flight?date=${d}&carrier=${c.toUpperCase()}&flight=${f}`;
      if (origin.trim()) url += `&origin=${origin.trim().toUpperCase()}`;
      if (dest.trim()) url += `&dest=${dest.trim().toUpperCase()}`;

      const [flightRes, commitRes] = await Promise.all([
        fetch(url),
        fetch(`${API}/api/commitments/${c.toUpperCase()}`),
      ]);
      if (!flightRes.ok) throw new Error(`API error ${flightRes.status}`);
      const flightData = await flightRes.json();
      setResult(flightData);
      if (commitRes.ok) setCommitments(await commitRes.json());
    } catch (err) {
      setError(err instanceof Error ? err.message : "unknown error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const d = searchParams.get("date");
    const c = searchParams.get("carrier");
    const f = searchParams.get("flight");
    if (!autoSearched.current && d && c && f) {
      autoSearched.current = true;
      doLookup(d, c, f);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    doLookup(date, carrier, flightNum, originFilter, destFilter);
  }

  const disrupted = result?.legs.filter(isDisrupted) ?? [];
  const normal = result?.legs.filter((l) => !isDisrupted(l)) ?? [];

  const inputCls = "bg-white border border-zinc-300 rounded-lg px-3 py-2 text-sm text-zinc-900 focus:outline-none focus:border-zinc-500 focus:ring-2 focus:ring-zinc-100 font-mono uppercase";

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold mb-1">Check a flight</h1>
        <p className="text-zinc-500 text-sm">
          Enter your flight below. We&apos;ll show you what actually happened that day and what other airlines were reporting at the same airports.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white border border-zinc-200 rounded-xl p-5 flex flex-wrap gap-4 items-end">
        <label className="flex flex-col gap-1 text-xs text-zinc-500">
          Date
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="bg-white border border-zinc-300 rounded-lg px-3 py-2 text-sm text-zinc-900 focus:outline-none focus:border-zinc-500 focus:ring-2 focus:ring-zinc-100"
            required
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-zinc-500">
          Airline code
          <input
            type="text"
            value={carrier}
            onChange={(e) => setCarrier(e.target.value.toUpperCase())}
            placeholder="UA"
            maxLength={3}
            className={`${inputCls} w-20`}
            required
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-zinc-500">
          Flight number
          <input
            type="number"
            value={flightNum}
            onChange={(e) => setFlightNum(e.target.value)}
            placeholder="1546"
            className={`${inputCls} w-28`}
            required
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-zinc-500">
          From <span className="text-zinc-400">(optional)</span>
          <input
            type="text"
            value={originFilter}
            onChange={(e) => setOriginFilter(e.target.value.toUpperCase())}
            placeholder="SAN"
            maxLength={3}
            className={`${inputCls} w-20`}
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-zinc-500">
          To <span className="text-zinc-400">(optional)</span>
          <input
            type="text"
            value={destFilter}
            onChange={(e) => setDestFilter(e.target.value.toUpperCase())}
            placeholder="EWR"
            maxLength={3}
            className={`${inputCls} w-20`}
          />
        </label>
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2 bg-zinc-900 text-white rounded-lg text-sm font-medium hover:bg-zinc-700 disabled:opacity-50 transition-colors"
        >
          {loading ? "searching…" : "Check flight"}
        </button>
      </form>

      {error && (
        <p className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg px-4 py-3">
          Error: {error} — is the API running?{" "}
          <code className="font-mono text-red-500">uvicorn pipeline.api:app --reload</code>
        </p>
      )}

      {result && !result.found && (
        <div className="text-zinc-600 text-sm bg-zinc-50 border border-zinc-200 rounded-lg px-4 py-3 space-y-1">
          <p>Flight not found.</p>
          <p className="text-zinc-400">
            This might be a foreign airline, an international route, a flight operated by a regional partner, or data we haven&apos;t loaded yet.
          </p>
        </div>
      )}

      {result?.found && (
        <div className="space-y-4">
          {disrupted.map((leg, i) => (
            <LegCard key={i} leg={leg} commitments={commitments} />
          ))}

          {normal.length > 0 && (
            <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
              <button
                onClick={() => setShowNormal((s) => !s)}
                className="w-full flex items-center justify-between px-5 py-3 text-sm text-zinc-500 hover:text-zinc-700 hover:bg-zinc-50 transition-colors"
              >
                <span>{normal.length} leg{normal.length !== 1 ? "s" : ""} operated normally</span>
                <span>{showNormal ? "▲" : "▼"}</span>
              </button>
              {showNormal && normal.map((leg, i) => <NormalLegRow key={i} leg={leg} />)}
            </div>
          )}

          {disrupted.length === 0 && normal.length > 0 && (
            <p className="text-zinc-500 text-sm">All legs operated normally.</p>
          )}
        </div>
      )}
    </div>
  );
}

export default function LookupPage() {
  return (
    <Suspense>
      <LookupPageInner />
    </Suspense>
  );
}
