"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { CASE_STUDIES } from "../lib/scenarios";

export const NAV_ITEMS = [
  { href: "/", id: "overview", label: "Overview" },
  { href: "/demonstration", id: "demonstration", label: "Demonstration" },
  { href: "/servers", id: "servers", label: "Server Monitoring" },
  { href: "/topology", id: "topology", label: "Network Topology" },
  { href: "/simulator", id: "simulator", label: "Request Simulator" },
  { href: "/analytics", id: "analytics", label: "Analytics" },
  { href: "/logs", id: "logs", label: "Activity Logs" },
  { href: "/incidents", id: "incidents", label: "Incident History" },
  { href: "/case-studies", id: "case-studies", label: "Case Studies" },
];

function NavIcon({ id, active }) {
  const cls = `w-4 h-4 shrink-0 transition-colors ${
    active ? "text-emerald-400" : "text-zinc-500 group-hover:text-zinc-300"
  }`;
  switch (id) {
    case "overview":
      return (
        <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <rect x="3" y="3" width="7" height="7" rx="1.5" strokeWidth="1.75" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" strokeWidth="1.75" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" strokeWidth="1.75" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" strokeWidth="1.75" />
        </svg>
      );
    case "demonstration":
      return (
        <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.75}
            d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.75}
            d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      );
    case "servers":
      return (
        <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.75}
            d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01"
          />
        </svg>
      );
    case "topology":
      return (
        <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <circle cx="5" cy="12" r="2.5" strokeWidth="1.75" />
          <circle cx="19" cy="6" r="2" strokeWidth="1.75" />
          <circle cx="19" cy="12" r="2" strokeWidth="1.75" />
          <circle cx="19" cy="18" r="2" strokeWidth="1.75" />
          <line x1="7.5" y1="12" x2="17" y2="6" strokeWidth="1.75" strokeLinecap="round" />
          <line x1="7.5" y1="12" x2="17" y2="12" strokeWidth="1.75" strokeLinecap="round" />
          <line x1="7.5" y1="12" x2="17" y2="18" strokeWidth="1.75" strokeLinecap="round" />
        </svg>
      );
    case "simulator":
      return (
        <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
      );
    case "analytics":
      return (
        <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.75}
            d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
          />
        </svg>
      );
    case "logs":
      return (
        <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.75}
            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
          />
        </svg>
      );
    case "incidents":
      return (
        <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.75}
            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
          />
        </svg>
      );
    default:
      return (
        <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.75}
            d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
          />
        </svg>
      );
  }
}

function BrandIcon() {
  return (
    <svg className="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="2.5" strokeWidth="2" />
      <circle cx="12" cy="4" r="1.5" strokeWidth="1.75" />
      <circle cx="20" cy="8" r="1.5" strokeWidth="1.75" />
      <circle cx="20" cy="16" r="1.5" strokeWidth="1.75" />
      <circle cx="12" cy="20" r="1.5" strokeWidth="1.75" />
      <circle cx="4" cy="8" r="1.5" strokeWidth="1.75" />
      <circle cx="4" cy="16" r="1.5" strokeWidth="1.75" />
      <line x1="12" y1="9.5" x2="12" y2="5.5" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="12" y1="9.5" x2="18.6" y2="9.4" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="12" y1="14.5" x2="18.6" y2="14.6" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="12" y1="14.5" x2="12" y2="18.5" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="12" y1="9.5" x2="5.4" y2="9.4" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="12" y1="14.5" x2="5.4" y2="14.6" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export default function Sidebar({ health, apiDisconnected }) {
  const pathname = usePathname();
  const isCaseStudiesSection = pathname?.startsWith("/case-studies");
  const [casesOpen, setCasesOpen] = useState(true);

  const lbOnline = !apiDisconnected && health?.load_balancer?.status === "ONLINE";
  const apiAlive = !apiDisconnected;

  return (
    <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-[#080c0a] border-r border-[#17241d] sticky top-0 h-screen">
      {/* Brand Header */}
      <Link
        href="/"
        className="px-5 py-5 border-b border-[#17241d] flex items-center gap-3 hover:bg-[#0b110e] transition-colors"
      >
        <div className="h-9 w-9 rounded-lg bg-emerald-500/10 border border-emerald-500/35 shadow-[0_0_15px_rgba(16,185,129,0.18)] flex items-center justify-center shrink-0">
          <BrandIcon />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-white tracking-tight truncate">
            NetLB NOC
          </p>
          <p className="text-[11px] text-emerald-400/80 truncate">
            Layer 4 TCP Monitor
          </p>
        </div>
      </Link>

      {/* Navigation */}
      <nav
        className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto"
        aria-label="Primary Sidebar Navigation"
      >
        <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-widest text-zinc-500">
          Modules
        </p>

        {NAV_ITEMS.filter((item) => item.id !== "case-studies").map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname?.startsWith(item.href);

          return (
            <Link
              key={item.id}
              href={item.href}
              className={`group flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors duration-150 ${
                isActive
                  ? "bg-emerald-500/10 text-emerald-300 border border-emerald-500/30"
                  : "text-zinc-400 hover:text-zinc-100 hover:bg-[#0e1612] border border-transparent"
              }`}
            >
              <NavIcon id={item.id} active={isActive} />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}

        {/* Case Studies Parent + 5 Submodules */}
        <div className="pt-2">
          <div
            className={`flex items-center justify-between rounded-lg border transition-colors ${
              isCaseStudiesSection
                ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
                : "text-zinc-400 hover:text-zinc-100 hover:bg-[#0e1612] border-transparent"
            }`}
          >
            <Link
              href="/case-studies"
              className="group flex-1 flex items-center gap-3 px-3 py-2 text-[13px] font-medium min-w-0"
            >
              <NavIcon id="case-studies" active={isCaseStudiesSection} />
              <span className="truncate">Case Studies</span>
            </Link>
            <button
              type="button"
              onClick={() => setCasesOpen((prev) => !prev)}
              aria-label="Toggle Case Study scenarios"
              className="px-2.5 py-2 text-zinc-400 hover:text-emerald-300 transition-colors"
            >
              <svg
                className={`w-3.5 h-3.5 transition-transform ${
                  casesOpen ? "rotate-90" : ""
                }`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>

          {casesOpen && (
            <div className="mt-1 ml-3 pl-3 border-l border-[#1a2a22] space-y-0.5">
              {CASE_STUDIES.map((sc) => {
                const isSubActive = pathname === sc.path;
                return (
                  <Link
                    key={sc.slug}
                    href={sc.path}
                    className={`flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs transition-colors ${
                      isSubActive
                        ? "bg-emerald-500/15 text-emerald-300 font-semibold border border-emerald-500/30"
                        : "text-zinc-400 hover:text-zinc-100 hover:bg-[#0e1612] border border-transparent"
                    }`}
                  >
                    <span className="font-mono text-[10px] text-emerald-400/90 shrink-0">
                      S{sc.id}
                    </span>
                    <span className="truncate">{sc.shortTitle}</span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </nav>

      {/* Control Plane Status */}
      <div className="p-4 border-t border-[#17241d]">
        <div className="rounded-lg bg-[#050807] border border-[#17241d] p-3.5 space-y-2.5 text-xs">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-zinc-500">
            Control Plane
          </p>

          <div className="flex items-center justify-between">
            <span className="text-zinc-400">Load Balancer</span>
            <span className="inline-flex items-center gap-1.5 font-mono text-zinc-200 tabular-nums">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  apiDisconnected
                    ? "bg-zinc-500"
                    : lbOnline
                    ? "bg-emerald-400 dot-pulse"
                    : "bg-rose-400"
                }`}
              />
              :9000
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-zinc-400">Flask API</span>
            <span className="inline-flex items-center gap-1.5 font-mono text-zinc-200 tabular-nums">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  apiAlive ? "bg-emerald-400 dot-pulse" : "bg-rose-400"
                }`}
              />
              :5000
            </span>
          </div>

          <div className="border-t border-[#17241d] pt-2.5 flex items-center justify-between">
            <span className="text-zinc-400">Policy</span>
            <span className="font-mono text-emerald-400 font-semibold">
              Round Robin
            </span>
          </div>

          {!apiDisconnected && health && (
            <div className="flex items-center justify-between">
              <span className="text-zinc-400">Backend Pool</span>
              <span
                className={`font-mono font-semibold tabular-nums ${
                  health.online_servers === health.total_servers
                    ? "text-emerald-400"
                    : health.online_servers > 0
                    ? "text-amber-400"
                    : "text-rose-400"
                }`}
              >
                {health.online_servers}/{health.total_servers} UP
              </span>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
