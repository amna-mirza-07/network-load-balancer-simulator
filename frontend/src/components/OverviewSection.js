"use client";

import Link from "next/link";
import { CASE_STUDIES } from "../lib/scenarios";

function StatIcon({ type }) {
  const cls = "w-4 h-4";
  switch (type) {
    case "total":
      return (
        <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M4 7h16M4 12h16M4 17h10" />
        </svg>
      );
    case "success":
      return (
        <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      );
    case "failed":
      return (
        <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      );
    case "servers":
      return (
        <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2" />
        </svg>
      );
    case "latency":
      return (
        <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      );
    default:
      return (
        <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
        </svg>
      );
  }
}

export default function OverviewSection({
  stats,
  health,
  apiDisconnected,
  isLoading,
}) {
  const showDash = isLoading || apiDisconnected;
  const total = stats?.total_requests ?? 0;
  const successful = stats?.successful_requests ?? 0;
  const failed = stats?.failed_requests ?? 0;
  const successRate = stats?.success_rate ?? 0;

  const serverProbes = (health?.servers || [])
    .map((s) => s.probe_latency_ms)
    .filter((v) => typeof v === "number");
  const probeAvg =
    serverProbes.length > 0
      ? serverProbes.reduce((a, b) => a + b, 0) / serverProbes.length
      : null;
  const avgResponseMs =
    stats?.avg_response_time_ms != null ? stats.avg_response_time_ms : probeAvg;

  const activeServersValue =
    showDash || !health ? "—" : `${health.online_servers} / ${health.total_servers}`;

  const lbStatus =
    showDash || !health?.load_balancer ? "UNKNOWN" : health.load_balancer.status;

  const kpiCards = [
    {
      icon: "total",
      label: "Total Requests",
      value: showDash || !stats ? "—" : total.toLocaleString(),
      sub: "SQLite logged total",
      valueColor: "text-white",
      accentBorder: "border-l-emerald-500/70",
      iconWrap: "bg-emerald-500/10 text-emerald-400 border-emerald-500/25",
    },
    {
      icon: "success",
      label: "Successful",
      value: showDash || !stats ? "—" : successful.toLocaleString(),
      sub: showDash || !stats ? "Awaiting API" : `${successRate.toFixed(1)}% success rate`,
      valueColor: "text-emerald-400",
      accentBorder: "border-l-emerald-400/80",
      iconWrap: "bg-emerald-500/10 text-emerald-400 border-emerald-500/25",
    },
    {
      icon: "failed",
      label: "Failed",
      value: showDash || !stats ? "—" : failed.toLocaleString(),
      sub: "503 / queue / offline",
      valueColor: "text-rose-400",
      accentBorder: "border-l-rose-500/70",
      iconWrap: "bg-rose-500/10 text-rose-400 border-rose-500/25",
    },
    {
      icon: "servers",
      label: "Active Servers",
      value: activeServersValue,
      sub: "Healthy TCP nodes",
      valueColor: "text-emerald-300",
      accentBorder: "border-l-emerald-500/70",
      iconWrap: "bg-emerald-500/10 text-emerald-400 border-emerald-500/25",
    },
    {
      icon: "latency",
      label: "Avg Response",
      value:
        showDash || avgResponseMs == null ? "—" : `${avgResponseMs.toFixed(2)} ms`,
      sub: "Measured TCP RTT",
      valueColor: "text-emerald-300",
      accentBorder: "border-l-emerald-500/60",
      iconWrap: "bg-emerald-500/10 text-emerald-400 border-emerald-500/25",
    },
    {
      icon: "algo",
      label: "Algorithm",
      value: stats?.algorithm || "Round Robin",
      sub: `LB ${lbStatus} · :9000`,
      valueColor: "text-emerald-400",
      accentBorder: "border-l-emerald-400/80",
      iconWrap: "bg-emerald-500/10 text-emerald-400 border-emerald-500/25",
      isText: true,
    },
  ];

  const servers = health?.servers || [];

  return (
    <div className="space-y-6">
      {/* Project Title & Overview Heading */}
      <div className="space-y-3">
        <div className="space-y-2">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            NETWORK LOAD BALANCER
          </h1>
          <div className="h-0.5 w-24 rounded-full bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.65)]" />
        </div>
        <h2 className="text-base font-semibold tracking-tight text-zinc-200 pt-1">
          Overview
        </h2>
      </div>

      {/* 6 Core KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpiCards.map((card) => (
          <div
            key={card.label}
            className={`rounded-xl bg-[#0b110e] border border-[#1a2a22] border-l-2 ${card.accentBorder} p-4 shadow-sm`}
          >
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 truncate">
                {card.label}
              </p>
              <span
                className={`h-7 w-7 rounded-md border flex items-center justify-center shrink-0 ${card.iconWrap}`}
              >
                <StatIcon type={card.icon} />
              </span>
            </div>
            <p
              className={`font-bold tracking-tight ${
                card.isText ? "text-lg leading-7" : "text-2xl font-mono tabular-nums"
              } ${card.valueColor}`}
            >
              {card.value}
            </p>
            <p className="text-[11px] text-zinc-500 mt-1.5 truncate">{card.sub}</p>
          </div>
        ))}
      </div>

      {/* Concise Cluster Snapshot */}
      <div className="rounded-xl bg-[#0b110e] border border-[#1a2a22] p-5">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h2 className="text-sm font-semibold text-white">Backend Cluster Health</h2>
          <Link
            href="/servers"
            className="text-xs font-medium text-emerald-400 hover:text-emerald-300 transition-colors"
          >
            Manage servers &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {(servers.length > 0
            ? servers
            : [
                { id: 1, name: "Server 1", port: 9001, status: "UNKNOWN", requests_handled: 0 },
                { id: 2, name: "Server 2", port: 9002, status: "UNKNOWN", requests_handled: 0 },
                { id: 3, name: "Server 3", port: 9003, status: "UNKNOWN", requests_handled: 0 },
              ]
          ).map((srv) => {
            const isOnline = !apiDisconnected && srv.status === "ONLINE";
            const isOffline = !apiDisconnected && srv.status === "OFFLINE";
            return (
              <div
                key={srv.id}
                className={`rounded-lg border px-4 py-3 flex items-center justify-between gap-3 text-xs ${
                  isOffline
                    ? "bg-rose-500/[0.06] border-rose-500/35"
                    : isOnline
                    ? "bg-[#050807] border-emerald-500/30"
                    : "bg-[#050807] border-[#17241d]"
                }`}
              >
                <div className="min-w-0">
                  <p className="font-semibold text-white">
                    {srv.name}{" "}
                    <span className="font-mono text-zinc-400 font-normal">
                      :{srv.port}
                    </span>
                  </p>
                  <p className="text-[11px] font-mono text-zinc-500 mt-0.5 truncate">
                    {isOffline
                      ? srv.failure_reason || "Connection refused."
                      : `${srv.requests_handled ?? 0} requests handled`}
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded font-mono text-[10px] font-semibold border shrink-0 ${
                    isOffline
                      ? "bg-rose-500/10 text-rose-300 border-rose-500/30"
                      : isOnline
                      ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
                      : "bg-zinc-800 text-zinc-300 border-zinc-700"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isOffline
                        ? "bg-rose-400"
                        : isOnline
                        ? "bg-emerald-400 dot-pulse"
                        : "bg-zinc-400"
                    }`}
                  />
                  {apiDisconnected ? "UNKNOWN" : srv.status}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Case Studies Quick Launcher */}
      <div className="rounded-xl bg-[#0b110e] border border-[#1a2a22] p-5">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h2 className="text-sm font-semibold text-white">Case Study Workspaces</h2>
          <Link
            href="/case-studies"
            className="text-xs font-medium text-emerald-400 hover:text-emerald-300 transition-colors"
          >
            All scenarios &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {CASE_STUDIES.map((sc) => (
            <Link
              key={sc.slug}
              href={sc.path}
              className="group rounded-lg bg-[#050807] border border-[#1a2a22] hover:border-emerald-500/50 p-3.5 transition-colors flex flex-col justify-between"
            >
              <div>
                <span className="text-[10px] font-mono text-emerald-400">
                  Scenario {sc.id}
                </span>
                <p className="text-xs font-semibold text-white mt-1 group-hover:text-emerald-300 transition-colors">
                  {sc.shortTitle}
                </p>
              </div>
              <span className="text-[11px] text-zinc-500 group-hover:text-emerald-400 mt-3 transition-colors">
                Open workspace &rarr;
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
