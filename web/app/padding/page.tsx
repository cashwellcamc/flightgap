"use client";

import { useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

const API = "http://localhost:8000";

interface PaddingRow {
  carrier: string;
  route: string;
  yr: number;
  flights: number;
  avg_sched_min: number;
  median_actual_min: number;
  padding_min: number;
  pct_60min_late: number;
  p90_arr_delay_min: number;
}

function padColor(min: number) {
  if (min >= 20) return "text-red-600";
  if (min >= 10) return "text-amber-600";
  if (min < 0) return "text-emerald-600";
  return "text-zinc-700";
}

const CARRIER_COLORS = [
  "#2563eb",
  "#059669",
  "#d97706",
  "#db2777",
  "#7c3aed",
  "#e11d48",
];

function buildTakeaway(rows: PaddingRow[]): string {
  if (rows.length === 0) return "";
  const top = rows.reduce((best, r) => (r.flights > best.flights ? r : best), rows[0]);
  const years = [...new Set(rows.filter(r => r.carrier === top.carrier).map(r => r.yr))].sort();
  const firstYear = years[0];
  const lastYear = years[years.length - 1];

  if (firstYear === lastYear) {
    return `In ${firstYear}, ${top.carrier} scheduled an average of ${top.avg_sched_min} min on ${top.route} but flights typically took ${top.median_actual_min} min — ${top.padding_min > 0 ? `${top.padding_min} minutes of built-in cushion` : `${Math.abs(top.padding_min)} minutes under the scheduled time`}.`;
  }

  const firstRow = rows.find(r => r.carrier === top.carrier && r.yr === firstYear);
  const lastRow = rows.find(r => r.carrier === top.carrier && r.yr === lastYear);
  if (!firstRow || !lastRow) return "";

  const change = lastRow.padding_min - firstRow.padding_min;
  const direction = change > 0 ? "up" : "down";
  return `On ${top.route}, ${top.carrier} has built ${Math.abs(change)} min ${direction} in schedule cushion since ${firstYear} — from ${firstRow.padding_min} min of padding to ${lastRow.padding_min} min. The route is now scheduled ${lastRow.avg_sched_min} min but typically takes ${lastRow.median_actual_min} min.`;
}

function buildChartData(rows: PaddingRow[]) {
  const carriers = [...new Set(rows.map(r => r.carrier))].sort();
  const years = [...new Set(rows.map(r => r.yr))].sort();

  return years.map(yr => {
    const point: Record<string, number | string> = { yr };
    for (const c of carriers) {
      const row = rows.find(r => r.carrier === c && r.yr === yr);
      if (row) {
        point[`${c}_sched`] = row.avg_sched_min;
        point[`${c}_actual`] = row.median_actual_min;
      }
    }
    return point;
  });
}

export default function PaddingPage() {
  const [route, setRoute] = useState("SAN-EWR");
  const [rows, setRows] = useState<PaddingRow[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function search(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setRows(null);
    try {
      const param = route.trim() ? `&route=${route.trim().toUpperCase()}` : "";
      const res = await fetch(`${API}/api/padding?limit=50${param}`);
      if (!res.ok) throw new Error(`API error ${res.status}`);
      setRows(await res.json());
    } catch (err) {
      setError(err instanceof Error ? err.message : "unknown error");
    } finally {
      setLoading(false);
    }
  }

  const carriers = rows ? [...new Set(rows.map(r => r.carrier))].sort() : [];
  const chartData = rows ? buildChartData(rows) : [];
  const takeaway = rows ? buildTakeaway(rows) : "";
  const multiYear = rows ? [...new Set(rows.map(r => r.yr))].length > 1 : false;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold mb-1">Padded schedules</h1>
        <p className="text-zinc-500 text-sm">
          Airlines quietly add extra time to published schedules so the same slow flight still counts as &quot;on time.&quot;
          The gap between the scheduled time and how long the flight actually takes is the cushion they&apos;ve built in.
          If that gap is growing while actual flight times stay flat, the schedule is just being stretched to hide delays.
        </p>
      </div>

      <form onSubmit={search} className="bg-white border border-zinc-200 rounded-xl p-5 flex flex-wrap gap-4 items-end">
        <label className="flex flex-col gap-1 text-xs text-zinc-500">
          Route (optional)
          <input
            type="text"
            value={route}
            onChange={(e) => setRoute(e.target.value.toUpperCase())}
            placeholder="SAN-EWR"
            className="bg-white border border-zinc-300 rounded-lg px-3 py-2 text-sm text-zinc-900 font-mono uppercase w-32 focus:outline-none focus:border-zinc-500 focus:ring-2 focus:ring-zinc-100"
          />
        </label>
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2 bg-zinc-900 text-white rounded-lg text-sm font-medium hover:bg-zinc-700 disabled:opacity-50 transition-colors"
        >
          {loading ? "loading…" : "Search"}
        </button>
        {route && (
          <button
            type="button"
            onClick={() => { setRoute(""); setRows(null); }}
            className="px-3 py-2 text-zinc-400 text-sm hover:text-zinc-600 transition-colors"
          >
            clear
          </button>
        )}
      </form>

      {error && (
        <p className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg px-4 py-3">
          Error: {error} — is the API running?
        </p>
      )}

      {rows && rows.length === 0 && (
        <p className="text-zinc-500 text-sm">No data yet — need at least 50 flights on this route.</p>
      )}

      {rows && rows.length > 0 && (
        <div className="space-y-8">
          {/* Takeaway sentence */}
          <p className="text-zinc-700 text-sm leading-relaxed border-l-2 border-zinc-300 pl-4">
            {takeaway}
          </p>

          {/* Line chart */}
          {carriers.length > 0 && (
            <div className="bg-white border border-zinc-200 rounded-xl p-5 space-y-3">
              <p className="text-xs text-zinc-400 uppercase tracking-wider">
                Scheduled vs. typical actual flight time (minutes){multiYear ? " by year" : ""}
              </p>
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={chartData} margin={{ top: 4, right: 8, bottom: 4, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" />
                  <XAxis
                    dataKey="yr"
                    stroke="#d4d4d8"
                    tick={{ fill: "#a1a1aa", fontSize: 11 }}
                    tickLine={false}
                  />
                  <YAxis
                    stroke="#d4d4d8"
                    tick={{ fill: "#a1a1aa", fontSize: 11 }}
                    tickLine={false}
                    width={36}
                  />
                  <Tooltip
                    contentStyle={{ background: "#ffffff", border: "1px solid #e4e4e7", borderRadius: 8, fontSize: 12, boxShadow: "0 1px 4px rgba(0,0,0,0.08)" }}
                    labelStyle={{ color: "#71717a" }}
                    itemStyle={{ color: "#3f3f46" }}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: 11, color: "#a1a1aa", paddingTop: 8 }}
                    formatter={(value: string) => value.replace("_sched", " sched").replace("_actual", " actual")}
                  />
                  {carriers.map((c, i) => {
                    const color = CARRIER_COLORS[i % CARRIER_COLORS.length];
                    return [
                      <Line
                        key={`${c}_sched`}
                        type="monotone"
                        dataKey={`${c}_sched`}
                        stroke={color}
                        strokeDasharray="4 2"
                        strokeWidth={1.5}
                        dot={{ r: 3, fill: color }}
                        name={`${c}_sched`}
                        connectNulls
                      />,
                      <Line
                        key={`${c}_actual`}
                        type="monotone"
                        dataKey={`${c}_actual`}
                        stroke={color}
                        strokeWidth={2}
                        dot={{ r: 3, fill: color }}
                        name={`${c}_actual`}
                        connectNulls
                      />,
                    ];
                  })}
                </LineChart>
              </ResponsiveContainer>
              <p className="text-xs text-zinc-400">Dashed = scheduled time · Solid = typical actual time · Gap between them = built-in cushion</p>
            </div>
          )}

          {/* Table */}
          <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-zinc-400 text-xs uppercase tracking-wider border-b border-zinc-100 bg-zinc-50">
                    <th className="text-left py-3 px-4">Carrier</th>
                    <th className="text-left py-3 px-4">Route</th>
                    <th className="text-right py-3 px-4">Year</th>
                    <th className="text-right py-3 px-4">Flights</th>
                    <th className="text-right py-3 px-4">Scheduled</th>
                    <th className="text-right py-3 px-4">Typical actual</th>
                    <th className="text-right py-3 px-4">Cushion</th>
                    <th className="text-right py-3 px-4">% 1hr+ late</th>
                    <th className="text-right py-3 px-4">Worst 10% delay</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {rows.map((r, i) => (
                    <tr key={i} className="hover:bg-zinc-50 transition-colors">
                      <td className="py-2.5 px-4 text-zinc-700 font-mono">{r.carrier}</td>
                      <td className="py-2.5 px-4 text-zinc-700 font-mono">{r.route}</td>
                      <td className="py-2.5 px-4 text-right text-zinc-500 font-mono">{r.yr}</td>
                      <td className="py-2.5 px-4 text-right text-zinc-500 font-mono">{r.flights.toLocaleString()}</td>
                      <td className="py-2.5 px-4 text-right text-zinc-500 font-mono">{r.avg_sched_min}</td>
                      <td className="py-2.5 px-4 text-right text-zinc-500 font-mono">{r.median_actual_min}</td>
                      <td className={`py-2.5 px-4 text-right font-semibold font-mono ${padColor(r.padding_min)}`}>
                        {r.padding_min > 0 ? "+" : ""}{r.padding_min}
                      </td>
                      <td className="py-2.5 px-4 text-right text-zinc-500 font-mono">{r.pct_60min_late}%</td>
                      <td className="py-2.5 px-4 text-right text-zinc-500 font-mono">{r.p90_arr_delay_min}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
