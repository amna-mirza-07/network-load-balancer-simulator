"use client";

const NAV_ITEMS = [
  { id: "overview", label: "Overview" },
  { id: "servers", label: "Backend Servers" },
  { id: "architecture", label: "Network Architecture" },
  { id: "simulator", label: "Client Request Simulator" },
  { id: "logs", label: "Request Logs" },
];

function NavIcon({ id, active }) {
  const cls = `w-4 h-4 shrink-0 transition-colors ${
    active ? "text-sky-400" : "text-slate-500 group-hover:text-slate-300"
  }`;
  switch (id) {
    case "overview":
      return (
        <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <rect x="3" y="3" width="7" height="7" rx="1.5" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "servers":
      return (
        <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01" />
        </svg>
      );
    case "architecture":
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
    default:
      return (
        <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      );
  }
}

function BrandIcon() {
  return (
    <svg className="w-5 h-5 text-sky-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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

export default function Sidebar({
  activeSection,
  onSelectSection,
  health,
  apiDisconnected,
}) {
  const lbOnline = !apiDisconnected && health?.load_balancer?.status === "ONLINE";
  const apiAlive = !apiDisconnected;

  return (
    <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-[#080f20] border-r border-[#1a2944] sticky top-0 h-screen">
      {/* Brand header */}
      <div className="px-5 py-5 border-b border-[#1a2944] flex items-center gap-3">
        <div className="h-9 w-9 rounded-lg bg-[#0d1e3a] border border-blue-500/30 flex items-center justify-center shrink-0">
          <BrandIcon />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-white tracking-tight truncate">
            NetLB Monitor
          </p>
          <p className="text-[11px] text-slate-400 truncate">
            Layer 4 TCP Proxy
          </p>
        </div>
      </div>

      {/* Navigation */}
      <nav
        className="flex-1 px-3 py-5 space-y-1 overflow-y-auto"
        aria-label="Dashboard sections"
      >
        <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
          Sections
        </p>
        {NAV_ITEMS.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={() => onSelectSection?.(item.id)}
              className={`group flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] font-medium transition-colors duration-150 ${
                isActive
                  ? "nav-active-bar bg-[#0d1e3a] text-sky-300 border border-blue-500/30"
                  : "text-slate-400 hover:text-slate-100 hover:bg-[#0d1831] border border-transparent"
              }`}
            >
              <NavIcon id={item.id} active={isActive} />
              <span className="truncate">{item.label}</span>
            </a>
          );
        })}
      </nav>

      {/* Control plane status panel */}
      <div className="p-4 border-t border-[#1a2944]">
        <div className="rounded-lg bg-[#060c1a] border border-[#1a2944] p-3.5 space-y-2.5 text-xs">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">
            Control Plane
          </p>

          <div className="flex items-center justify-between">
            <span className="text-slate-400">Load Balancer</span>
            <span className="inline-flex items-center gap-1.5 font-mono text-slate-200 tabular-nums">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  apiDisconnected
                    ? "bg-slate-500"
                    : lbOnline
                    ? "bg-emerald-400 dot-pulse"
                    : "bg-rose-400"
                }`}
              />
              :9000
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-slate-400">Flask API</span>
            <span className="inline-flex items-center gap-1.5 font-mono text-slate-200 tabular-nums">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  apiAlive ? "bg-emerald-400 dot-pulse" : "bg-rose-400"
                }`}
              />
              :5000
            </span>
          </div>

          <div className="border-t border-[#1a2944] pt-2.5 flex items-center justify-between">
            <span className="text-slate-400">Scheduler</span>
            <span className="font-mono text-sky-400 font-semibold">
              Round Robin
            </span>
          </div>

          {!apiDisconnected && health && (
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Backend Pool</span>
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

export { NAV_ITEMS };
