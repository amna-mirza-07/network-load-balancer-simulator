"use client";

import { NAV_ITEMS } from "./Sidebar";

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
  const getSystemBadge = () => {
    if (apiError) {
      return {
        label: "API DISCONNECTED",
        classes: "bg-rose-500/10 text-rose-300 border-rose-500/30",
        dot: "bg-rose-400",
      };
    }

    if (!health) {
      return {
        label: "CONNECTING...",
        classes: "bg-slate-700/30 text-slate-300 border-slate-600/40",
        dot: "bg-slate-400",
      };
    }

    if (health.status === "HEALTHY") {
      return {
        label: `HEALTHY · ${health.online_servers}/${health.total_servers} ONLINE`,
        classes: "bg-emerald-500/10 text-emerald-300 border-emerald-500/30",
        dot: "bg-emerald-400",
      };
    }

    if (health.status === "DEGRADED") {
      return {
        label: `DEGRADED · ${health.online_servers}/${health.total_servers} ONLINE`,
        classes: "bg-amber-500/10 text-amber-300 border-amber-500/30",
        dot: "bg-amber-400",
      };
    }

    return {
      label: "SYSTEM OFFLINE",
      classes: "bg-rose-500/10 text-rose-300 border-rose-500/30",
      dot: "bg-rose-400",
    };
  };

  const badge = getSystemBadge();

  return (
    <header className="sticky top-0 z-20 bg-[#0b1324]/95 backdrop-blur-sm border-b border-[#1a2742]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-white">
            Network Load Balancer Simulator
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Layer 4 TCP Round Robin Load Balancer &bull; Health Monitoring &amp; Traffic Operations
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border ${badge.classes}`}
          >
            <span className={`h-2 w-2 rounded-full ${badge.dot}`} />
            {badge.label}
          </span>

          <button
            type="button"
            onClick={onToggleAutoRefresh}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              autoRefresh
                ? "bg-[#111c34] text-sky-300 border-blue-500/30 hover:bg-[#162442]"
                : "bg-[#091121] text-slate-400 border-[#1d2d4e] hover:text-slate-200"
            }`}
          >
            {autoRefresh ? "Auto: 2.5s" : "Auto: Paused"}
          </button>

          <button
            type="button"
            onClick={onManualRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white transition-colors"
          >
            <svg
              className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`}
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
            {isRefreshing ? "Refreshing" : "Refresh"}
          </button>

          {lastUpdated && (
            <span className="text-xs font-mono text-slate-500 hidden sm:inline">
              {lastUpdated}
            </span>
          )}
        </div>
      </div>

      {/* Compact Horizontal Section Bar for Mobile / Tablet */}
      <div className="lg:hidden border-t border-[#1a2742] px-4 py-2 flex items-center gap-1.5 overflow-x-auto">
        {NAV_ITEMS.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={() => onSelectSection && onSelectSection(item.id)}
              className={`px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                isActive
                  ? "bg-blue-600/20 text-sky-300 border border-blue-500/30"
                  : "text-slate-400 hover:text-slate-100"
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
