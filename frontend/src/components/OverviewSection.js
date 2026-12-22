"use client";

import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

const BAR_COLORS = ["#38bdf8", "#3b82f6", "#10b981"];

export default function OverviewSection({
  stats,
  health,
  apiDisconnected,
  isLoading,
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const showDash = isLoading || apiDisconnected;
  const total = stats?.total_requests ?? 0;
  const successful = stats?.successful_requests ?? 0;
  const failed = stats?.failed_requests ?? 0;
  const successRate = stats?.success_rate ?? 0;

  const activeServersValue =
    showDash || !health
      ? "—"
      : `${health.online_servers} / ${health.total_servers}`;

  const chartData =
    !apiDisconnected && stats?.distribution && stats.distribution.length > 0
      ? stats.distribution
      : [
          { server: "Server 1", port: 9001, requests: 0 },
          { server: "Server 2", port: 9002, requests: 0 },
          { server: "Server 3", port: 9003, requests: 0 },
        ];

  const totalDistributed = chartData.reduce(
    (sum, item) => sum + (item.requests || 0),
    0
  );

  const cards = [
    {
      label: "Total Requests",
      value: showDash || !stats ? "—" : total.toLocaleString(),
      subtext: "Logged in SQLite",
      accent: "text-white",
    },
    {
      label: "Successful Requests",
      value: showDash || !stats ? "—" : successful.toLocaleString(),
      subtext: showDash || !stats ? "Awaiting API" : `${successRate.toFixed(1)}% success rate`,
      accent: "text-emerald-400",
    },
    {
      label: "Failed Requests",
      value: showDash || !stats ? "—" : failed.toLocaleString(),
      subtext: "503 / backend unreachable",
      accent: "text-rose-400",
    },
    {
      label: "Active Servers",
      value: activeServersValue,
      subtext: "Healthy TCP backends",
      accent: "text-sky-400",
    },
    {
      label: "Algorithm",
      value: "Round Robin",
      subtext: "Layer 4 TCP scheduling",
      accent: "text-blue-400",
      isText: true,
    },
  ];

  return (
    <section id="overview" aria-label="Overview">
      <div className="mb-4">
        <h2 className="text-base font-semibold text-white">Overview</h2>
        <p className="text-xs text-slate-400 mt-0.5">
          Real-time traffic metrics, backend availability, and Round Robin request distribution
        </p>
      </div>

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-4">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-xl bg-[#0f182d] border border-[#1d2d4e] p-4 shadow-sm"
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {card.label}
            </p>
            <p
              className={`mt-2 font-bold tracking-tight ${
                card.isText
                  ? "text-xl sm:text-2xl"
                  : "text-2xl sm:text-3xl font-mono"
              } ${card.accent}`}
            >
              {card.value}
            </p>
            <p className="text-xs text-slate-500 mt-1.5">{card.subtext}</p>
          </div>
        ))}
      </div>

      {/* Traffic Distribution Chart + Delivery Summary */}
      <div className="mt-4 grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2 rounded-xl bg-[#0f182d] border border-[#1d2d4e] p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-semibold text-white">
                Request Distribution by Backend Server
              </h3>
              <p className="text-xs text-slate-400">
                Successful TCP requests served per backend instance
              </p>
            </div>
            <span className="text-xs font-mono text-slate-300 bg-[#091121] border border-[#1d2d4e] px-2.5 py-1 rounded-md">
              {showDash ? "—" : `${totalDistributed} routed`}
            </span>
          </div>

          <div className="h-56 w-full">
            {isLoading || !mounted ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                Loading distribution chart...
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 8, right: 12, left: -12, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#1a2742" vertical={false} />
                  <XAxis
                    dataKey="server"
                    stroke="#64748b"
                    tick={{ fill: "#cbd5e1", fontSize: 12 }}
                    axisLine={{ stroke: "#1d2d4e" }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    stroke="#64748b"
                    tick={{ fill: "#94a3b8", fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(30, 45, 74, 0.35)" }}
                    contentStyle={{
                      backgroundColor: "#091121",
                      border: "1px solid #1d2d4e",
                      borderRadius: "0.5rem",
                      color: "#f1f5f9",
                      fontSize: "12px",
                    }}
                    formatter={(value) => [`${value} requests`, "Handled"]}
                  />
                  <Bar dataKey="requests" radius={[6, 6, 0, 0]} maxBarSize={64}>
                    {chartData.map((entry, idx) => (
                      <Cell
                        key={entry.server}
                        fill={BAR_COLORS[idx % BAR_COLORS.length]}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="rounded-xl bg-[#0f182d] border border-[#1d2d4e] p-5 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold text-white">
              Delivery &amp; Balance Breakdown
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Share of successful requests across the pool
            </p>

            <div className="mt-4 rounded-lg bg-[#091121] border border-[#1a2742] p-3.5">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="text-slate-400">Overall Success Rate</span>
                <span className="font-mono font-semibold text-emerald-400">
                  {showDash || !stats ? "—" : `${successRate.toFixed(1)}%`}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-[#16223d] overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                  style={{
                    width: `${
                      showDash ? 0 : Math.min(100, Math.max(0, successRate))
                    }%`,
                  }}
                />
              </div>
            </div>
          </div>

          <div className="mt-4 space-y-2.5">
            {chartData.map((item, idx) => {
              const share =
                !showDash && totalDistributed > 0
                  ? ((item.requests / totalDistributed) * 100).toFixed(1)
                  : "0.0";
              return (
                <div
                  key={item.server}
                  className="flex items-center justify-between rounded-lg bg-[#091121] border border-[#1a2742] px-3 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-sm shrink-0"
                      style={{
                        backgroundColor: BAR_COLORS[idx % BAR_COLORS.length],
                      }}
                    />
                    <span className="font-medium text-slate-200">
                      {item.server}
                    </span>
                    <span className="font-mono text-slate-500">
                      :{item.port}
                    </span>
                  </div>
                  <div className="font-mono text-right">
                    <span className="font-semibold text-white">
                      {showDash ? "—" : item.requests}
                    </span>
                    <span className="text-slate-500 ml-2">
                      ({showDash ? "—" : `${share}%`})
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
