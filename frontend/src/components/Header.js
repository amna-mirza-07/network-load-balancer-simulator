"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS } from "./Sidebar";
import { CASE_STUDIES } from "../lib/scenarios";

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

function getPageMeta(pathname) {
  const sc = CASE_STUDIES.find((c) => c.path === pathname);
  if (sc) {
    return {
      title: sc.title,
      subtitle: "Case Study Workspace",
    };
  }
  const nav = NAV_ITEMS.find((n) =>
    n.href === "/" ? pathname === "/" : pathname?.startsWith(n.href)
  );
  return {
    title: nav?.label || "Network Load Balancer Simulator",
    subtitle: "TCP Round Robin · 127.0.0.1:9000",
  };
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
      cls: "bg-zinc-800/50 text-zinc-300 border-zinc-700",
      dot: "bg-zinc-400",
    };
  }
  if (health.status === "HEALTHY") {
    return {
      label: `HEALTHY · ${health.online_servers}/${health.total_servers} UP`,
      cls: "bg-emerald-500/10 text-emerald-300 border-emerald-500/35",
      dot: "bg-emerald-400 dot-pulse",
    };
  }
  if (health.status === "DEGRADED") {
    return {
      label: `DEGRADED · ${health.online_servers}/${health.total_servers} UP`,
      cls: "bg-amber-500/10 text-amber-300 border-amber-500/35",
      dot: "bg-amber-400 dot-pulse",
    };
  }
  return {
    label: "ALL SERVERS OFFLINE",
    cls: "bg-rose-500/10 text-rose-300 border-rose-500/35",
    dot: "bg-rose-400",
  };
}

export default function Header({
  health,
  apiError,
  isRefreshing,
  autoRefresh,
  lastUpdated,
  onToggleAutoRefresh,
  onManualRefresh,
}) {
  const pathname = usePathname();
  const meta = getPageMeta(pathname);
  const badge = getSystemBadge(health, apiError);

  return (
    <header className="sticky top-0 z-20 bg-[#080c0a]/95 backdrop-blur-sm border-b border-[#17241d]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-semibold tracking-tight text-white leading-tight truncate">
            {meta.title}
          </h1>
          <p className="text-xs text-zinc-400 mt-0.5 truncate">
            Network Load Balancer Simulator &bull; {meta.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border ${badge.cls}`}
          >
            <span className={`h-2 w-2 rounded-full shrink-0 ${badge.dot}`} />
            {badge.label}
          </span>

          <button
            type="button"
            onClick={onToggleAutoRefresh}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              autoRefresh
                ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/15"
                : "bg-[#080c0a] text-zinc-400 border-[#1b2b23] hover:text-zinc-200"
            }`}
          >
            {autoRefresh ? "Live: 2.5s" : "Live: Paused"}
          </button>

          <button
            type="button"
            onClick={onManualRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-black transition-colors"
          >
            <RefreshIcon spinning={isRefreshing} />
            {isRefreshing ? "Syncing…" : "Refresh"}
          </button>

          {lastUpdated && (
            <span className="text-xs font-mono text-zinc-500 hidden sm:inline tabular-nums">
              {lastUpdated}
            </span>
          )}
        </div>
      </div>

      {/* Mobile Route Links */}
      <div className="lg:hidden border-t border-[#17241d] px-4 py-2 flex items-center gap-1 overflow-x-auto">
        {NAV_ITEMS.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname?.startsWith(item.href);

          return (
            <Link
              key={item.id}
              href={item.href}
              className={`px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                isActive
                  ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/35"
                  : "text-zinc-400 hover:text-zinc-100 border border-transparent"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
    </header>
  );
}
