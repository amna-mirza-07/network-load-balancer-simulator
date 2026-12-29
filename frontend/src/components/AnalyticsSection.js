"use client";

import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

const SERVER_COLORS = ["#10b981", "#34d399", "#059669"];

export default function AnalyticsSection({
  analytics,
  stats,
  apiDisconnected,
  isLoading,
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const showDash = isLoading || apiDisconnected;
  const workload =
    !apiDisconnected && analytics?.workload?.length
      ? analytics.workload
      : (stats?.distribution || []).map((item) => ({
          server: item.server,
          port: item.port,
          requests: item.requests,
          share_pct: item.share_pct ?? 0,
          avg_response_time_ms: item.avg_response_time_ms ?? 0,
        }));

  const perfChartData = workload.map((w) => ({
    server: w.server,
    avg_ms: Number(w.avg_response_time_ms ?? w.probe_latency_ms ?? 0),
    requests: w.requests || 0,
  }));

  const latencySeries = !apiDisconnected ? analytics?.latency_series || [] : [];
  const trafficSeries = !apiDisconnected ? analytics?.traffic_series || [] : [];

  const total = analytics?.total_requests ?? stats?.total_requests ?? 0;
  const successRate = analytics?.success_rate ?? stats?.success_rate ?? 0;
  const avgLatency = analytics?.avg_response_time_ms ?? stats?.avg_response_time_ms ?? null;

  return (
    <section id="analytics" aria-label="Performance Analytics">
      <div className="mb-5">
        <div className="flex items-center gap-2.5 mb-1">
          <span className="h-4 w-1 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.7)] shrink-0" />
          <h2 className="text-base font-semibold tracking-tight text-white">
            Analytics Dashboard
          </h2>
        </div>
        <p className="text-xs text-zinc-400 pl-3.5">
          Server-wise workload, performance latency comparison, and SQLite traffic metrics
        </p>
      </div>

      {/* Summary Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        <div className="rounded-xl bg-[#0b110e] border border-[#1a2a22] p-4 shadow-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Average Response Time
          </p>
          <p className="text-2xl font-bold font-mono text-emerald-300 mt-2 tabular-nums">
            {showDash || avgLatency == null ? "—" : `${Number(avgLatency).toFixed(2)} ms`}
          </p>
          <p className="text-[11px] text-zinc-500 mt-1">Measured TCP round-trip</p>
        </div>

        <div className="rounded-xl bg-[#0b110e] border border-[#1a2a22] p-4 shadow-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Request Success Rate
          </p>
          <p className="text-2xl font-bold font-mono text-emerald-400 mt-2 tabular-nums">
            {showDash ? "—" : `${Number(successRate).toFixed(2)}%`}
          </p>
          <div className="mt-2 h-1.5 w-full rounded-full bg-[#050807] overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${showDash ? 0 : Math.min(100, Math.max(0, successRate))}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl bg-[#0b110e] border border-[#1a2a22] p-4 shadow-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Total Logged Traffic
          </p>
          <p className="text-2xl font-bold font-mono text-white mt-2 tabular-nums">
            {showDash ? "—" : total.toLocaleString()}
          </p>
          <p className="text-[11px] text-zinc-500 mt-1">
            {trafficSeries.length} recorded time buckets
          </p>
        </div>

        <div className="rounded-xl bg-[#0b110e] border border-[#1a2a22] p-4 shadow-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Latency Samples
          </p>
          <p className="text-2xl font-bold font-mono text-emerald-300 mt-2 tabular-nums">
            {showDash ? "—" : latencySeries.length}
          </p>
          <p className="text-[11px] text-zinc-500 mt-1">Recent timed requests</p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Server Performance Graph (Avg Latency per Server) */}
        <div className="lg:col-span-6 rounded-xl bg-[#0b110e] border border-[#1a2a22] p-5 shadow-sm">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-white">
              Server Performance Graph (Avg Latency ms)
            </h3>
            <p className="text-xs text-zinc-400">
              Average response latency measured per backend server
            </p>
          </div>

          <div className="h-56 w-full">
            {!mounted || isLoading ? (
              <div className="h-full flex items-center justify-center text-xs text-zinc-500">
                Loading chart…
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={perfChartData} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#18261f" vertical={false} />
                  <XAxis
                    dataKey="server"
                    stroke="#71717a"
                    tick={{ fill: "#d4d4d8", fontSize: 12 }}
                    axisLine={{ stroke: "#1a2a22" }}
                    tickLine={false}
                  />
                  <YAxis
                    stroke="#71717a"
                    tick={{ fill: "#a1a1aa", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    unit=" ms"
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(16, 185, 129, 0.08)" }}
                    contentStyle={{
                      backgroundColor: "#050807",
                      border: "1px solid #1e3328",
                      borderRadius: "0.5rem",
                      color: "#f4f4f5",
                      fontSize: "12px",
                    }}
                    formatter={(value) => [`${Number(value).toFixed(2)} ms`, "Avg Response"]}
                  />
                  <Bar dataKey="avg_ms" radius={[6, 6, 0, 0]} maxBarSize={60}>
                    {perfChartData.map((entry, idx) => (
                      <Cell key={entry.server} fill={SERVER_COLORS[idx % SERVER_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Response Time Trend */}
        <div className="lg:col-span-6 rounded-xl bg-[#0b110e] border border-[#1a2a22] p-5 shadow-sm">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-white">
              Live Response Time Trend
            </h3>
            <p className="text-xs text-zinc-400">
              Recent TCP round-trip response times across requests
            </p>
          </div>

          <div className="h-56 w-full">
            {!mounted || isLoading ? (
              <div className="h-full flex items-center justify-center text-xs text-zinc-500">
                Loading latency trend…
              </div>
            ) : latencySeries.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-zinc-500">
                Send requests to populate latency samples.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={latencySeries} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#18261f" vertical={false} />
                  <XAxis
                    dataKey="label"
                    stroke="#71717a"
                    tick={{ fill: "#a1a1aa", fontSize: 11 }}
                    axisLine={{ stroke: "#1a2a22" }}
                    tickLine={false}
                  />
                  <YAxis
                    stroke="#71717a"
                    tick={{ fill: "#a1a1aa", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    unit=" ms"
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#050807",
                      border: "1px solid #1e3328",
                      borderRadius: "0.5rem",
                      color: "#f4f4f5",
                      fontSize: "12px",
                    }}
                    formatter={(value, _name, item) => [
                      `${value} ms (${item?.payload?.server || "None"})`,
                      "Latency",
                    ]}
                  />
                  <Line
                    type="monotone"
                    dataKey="response_time_ms"
                    stroke="#34d399"
                    strokeWidth={2}
                    dot={{ r: 3, fill: "#10b981", strokeWidth: 0 }}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
