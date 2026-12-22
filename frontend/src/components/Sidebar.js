"use client";

const NAV_ITEMS = [
  { id: "overview", label: "Overview" },
  { id: "servers", label: "Backend Servers" },
  { id: "architecture", label: "Network Architecture" },
  { id: "simulator", label: "Request Simulator" },
  { id: "logs", label: "Request Logs" },
];

function NavIcon({ id }) {
  switch (id) {
    case "overview":
      return (
        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
        </svg>
      );
    case "servers":
      return (
        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01" />
        </svg>
      );
    case "architecture":
      return (
        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M7 12h10M7 12a3 3 0 11-6 0 3 3 0 016 0zm16-6a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0zm0 12a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0zm-5-12l-4 6m4 6l-4-6" />
        </svg>
      );
    case "simulator":
      return (
        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
      );
    default:
      return (
        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      );
  }
}

export default function Sidebar({
  activeSection,
  onSelectSection,
  health,
  apiDisconnected,
}) {
  const lbOnline = !apiDisconnected && health?.load_balancer?.status === "ONLINE";

  return (
    <>
      {/* Desktop Slim Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-60 shrink-0 bg-[#0b1324] border-r border-[#1a2742] sticky top-0 h-screen">
        <div className="px-5 py-5 border-b border-[#1a2742] flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-blue-600/15 border border-blue-500/30 flex items-center justify-center text-sky-400 shrink-0">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.8}
                d="M4 7h6m4 0h6M10 7l4 10m-4 0h10M4 17h6"
              />
            </svg>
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

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Dashboard Sections">
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Operations
          </p>
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={() => onSelectSection && onSelectSection(item.id)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-blue-600/15 text-sky-300 border border-blue-500/30"
                    : "text-slate-400 hover:text-slate-100 hover:bg-[#111c34] border border-transparent"
                }`}
              >
                <span className={isActive ? "text-sky-400" : "text-slate-500"}>
                  <NavIcon id={item.id} />
                </span>
                <span>{item.label}</span>
              </a>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#1a2742]">
          <div className="rounded-lg bg-[#091121] border border-[#1a2742] p-3 space-y-2 text-xs">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Control Plane
            </p>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Load Balancer</span>
              <span className="inline-flex items-center gap-1.5 font-mono text-slate-200">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    apiDisconnected
                      ? "bg-slate-500"
                      : lbOnline
                      ? "bg-emerald-400"
                      : "bg-rose-400"
                  }`}
                />
                :9000
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Flask API</span>
              <span className="inline-flex items-center gap-1.5 font-mono text-slate-200">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    apiDisconnected ? "bg-rose-400" : "bg-emerald-400"
                  }`}
                />
                :5000
              </span>
            </div>
            <div className="flex items-center justify-between pt-1 border-t border-[#1a2742]">
              <span className="text-slate-400">Policy</span>
              <span className="font-mono text-sky-400">Round Robin</span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}

export { NAV_ITEMS };
