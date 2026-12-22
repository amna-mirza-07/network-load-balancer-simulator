"use client";

import { NAV_ITEMS } from "./Sidebar";

/* ── Spinning refresh icon ─────────────────────────────────────────────── */
function RefreshIcon({ spinning }) {
  return (
    <svg
      className={`w-3.5 h-3.5 ${spinning ? "animate-spin" : ""}`}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
      />
    </svg>
  );
}

function getSystemBadge(health, apiError) {
  if (apiError) {
    return {
      label: "API DISCONNECTED",
      cls: "bg-rose-500/10 text-rose-300 border-rose-500/30",
      dot: "bg-rose-400",
    };
  }
  if (!health) {
    return {
      label: "CONNECTING…",
      cls: "bg-slate-700/20 text-slate-300 border-slate-600/30",
      dot: "bg-slate-400",
    };
  }
  if (health.status === "HEALTHY") {
    return {
      label: `HEALTHY · ${health.online_servers}/${health.total_servers} ONLINE`,
      cls: "bg-emerald-500/10 text-emerald-300 border-emerald-500/30",
      dot: "bg-emerald-400 dot-pulse",
    };
  }
  if (health.status === "DEGRADED") {
    return {
      label: `DEGRADED · ${health.online_servers}/${health.total_servers} ONLINE`,
      cls: "bg-amber-500/10 text-amber-300 border-amber-500/30",
      dot: "bg-amber-400",
    };
  }
  return {
    label: "SYSTEM OFFLINE",
    cls: "bg-rose-500/10 text-rose-300 border-rose-500/30",
    dot: "bg-rose-400",
  };
}

export default function Header({
  health,
  apiError,
  isRefreshing,
  autoRefresh,
  lastUpdated,
  activeSection,
  onSelectSection,
  onToggleAutoRefresh,
  onManualRefresh,
}) {
  const badge = getSystemBadge(health, apiError);

  return (
    <header className="sticky top-0 z-20 bg-[#080f20] border-b border-[#172035]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">

        {/* ── Title block ──────────────────────────────────────────────── */}
        <div className="min-w-0">
          <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-white leading-tight">
            Network Load Balancer Simulator
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Layer 4 TCP Round Robin &bull; Health Monitoring &bull; Traffic Operations
          </p>
        </div>

        {/* ── Control row ──────────────────────────────────────────────── */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">

          {/* System health badge */}
          <span
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border ${badge.cls}`}
          >
            <span className={`h-2 w-2 rounded-full shrink-0 ${badge.dot}`} />
            {badge.label}
          </span>

          {/* Auto-refresh toggle */}
          <button
            type="button"
            onClick={onToggleAutoRefresh}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              autoRefresh
                ? "bg-[#0d1e3a] text-sky-300 border-blue-500/30 hover:bg-[#122548]"
                : "bg-[#080f20] text-slate-400 border-[#1a2a44] hover:text-slate-200"
            }`}
          >
            {autoRefresh ? "Auto: 2.5 s" : "Auto: Paused"}
          </button>

          {/* Manual refresh */}
          <button
            type="button"
            onClick={onManualRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold
              bg-blue-700 hover:bg-blue-600 disabled:opacity-50 text-white transition-colors"
          >
            <RefreshIcon spinning={isRefreshing} />
            {isRefreshing ? "Refreshing…" : "Refresh"}
          </button>

          {lastUpdated && (
            <span className="text-xs font-mono text-slate-500 hidden sm:inline tabular-nums">
              {lastUpdated}
            </span>
          )}
        </div>
      </div>

      {/* ── Mobile / tablet section nav ───────────────────────────────── */}
      <div className="lg:hidden border-t border-[#172035] px-4 py-2 flex items-center gap-1 overflow-x-auto">
        {NAV_ITEMS.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={() => onSelectSection?.(item.id)}
              className={`px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                isActive
                  ? "bg-blue-600/20 text-sky-300 border border-blue-500/30"
                  : "text-slate-400 hover:text-slate-100 border border-transparent"
              }`}
            >
              {item.label}
            </a>
          );
        })}
      </div>
    </header>
  );
}
