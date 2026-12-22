"use client";

export default function NetworkArchitecture({
  health,
  servers,
  apiDisconnected,
}) {
  const lbStatus = apiDisconnected
    ? "UNKNOWN"
    : health?.load_balancer?.status || "UNKNOWN";
  const lbOnline = lbStatus === "ONLINE";

  const fallbackServers = [
    { id: 1, name: "Server 1", port: 9001, status: "UNKNOWN" },
    { id: 2, name: "Server 2", port: 9002, status: "UNKNOWN" },
    { id: 3, name: "Server 3", port: 9003, status: "UNKNOWN" },
  ];
  const serverList = servers && servers.length > 0 ? servers : fallbackServers;

  return (
    <section id="architecture" aria-label="Network Architecture">
      <div className="mb-4">
        <h2 className="text-base font-semibold text-white">
          Network Architecture
        </h2>
        <p className="text-xs text-slate-400 mt-0.5">
          Layer 4 TCP proxy topology showing live routing paths and failover state
        </p>
      </div>

      <div className="rounded-xl bg-[#0f182d] border border-[#1d2d4e] p-5 sm:p-6 shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-11 gap-4 items-center">
          {/* Tier 1: Client */}
          <div className="lg:col-span-3 rounded-xl bg-[#091121] border border-[#1d2d4e] p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Client Layer
              </span>
              <span className="text-[11px] font-mono text-sky-400">TCP</span>
            </div>
            <p className="text-sm font-semibold text-white mt-2">
              TCP Client
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Dashboard Simulator or CLI <span className="font-mono text-slate-300">client.py</span>
            </p>
            <div className="mt-3 pt-2.5 border-t border-[#1a2742] text-[11px] font-mono text-slate-400">
              Target &rarr; 127.0.0.1:9000
            </div>
          </div>

          {/* Connector 1 */}
          <div className="lg:col-span-1 flex flex-col items-center justify-center">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1">
              TCP
            </span>
            <div className="hidden lg:flex items-center w-full">
              <div className="h-[2px] flex-1 bg-sky-500/50" />
              <svg className="w-4 h-4 text-sky-400 -ml-1 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
            <svg className="w-4 h-4 text-sky-400 lg:hidden" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>

          {/* Tier 2: Load Balancer */}
          <div className="lg:col-span-3 rounded-xl bg-[#0b162e] border border-blue-500/40 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-sky-400">
                Load Balancer
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-semibold border ${
                  lbOnline
                    ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
                    : lbStatus === "UNKNOWN"
                    ? "bg-slate-700/30 text-slate-300 border-slate-600/40"
                    : "bg-rose-500/10 text-rose-300 border-rose-500/30"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    lbOnline
                      ? "bg-emerald-400"
                      : lbStatus === "UNKNOWN"
                      ? "bg-slate-400"
                      : "bg-rose-400"
                  }`}
                />
                {lbStatus}
              </span>
            </div>
            <p className="text-sm font-semibold text-white mt-2 font-mono">
              127.0.0.1:9000
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Algorithm: <span className="text-slate-200 font-medium">Round Robin</span>
            </p>
            <div className="mt-3 pt-2.5 border-t border-[#1a2742] text-[11px] font-mono text-slate-400">
              Health Probe: 2s interval
            </div>
          </div>

          {/* Connector 2: Branching arrows */}
          <div className="lg:col-span-1 flex flex-col items-center justify-center">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1">
              RR Pool
            </span>
            <svg
              className="hidden lg:block w-full h-28 text-slate-500"
              viewBox="0 0 60 112"
              fill="none"
              preserveAspectRatio="none"
            >
              <path
                d="M0 56 H24 M24 18 V94 M24 18 H56 M24 56 H56 M24 94 H56"
                stroke="#38bdf8"
                strokeOpacity="0.45"
                strokeWidth="2"
              />
            </svg>
            <svg className="w-4 h-4 text-sky-400 lg:hidden" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>

          {/* Tier 3: Three Backend Servers */}
          <div className="lg:col-span-3 space-y-2.5">
            {serverList.map((server) => {
              const status = apiDisconnected ? "UNKNOWN" : server.status;
              const isOnline = status === "ONLINE";
              const isOffline = status === "OFFLINE";

              return (
                <div
                  key={server.id}
                  className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-xs ${
                    isOnline
                      ? "bg-[#091121] border-emerald-500/30"
                      : isOffline
                      ? "bg-[#091121] border-rose-500/30"
                      : "bg-[#091121] border-[#1d2d4e]"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`h-2 w-2 rounded-full shrink-0 ${
                        isOnline
                          ? "bg-emerald-400"
                          : isOffline
                          ? "bg-rose-400"
                          : "bg-slate-400"
                      }`}
                    />
                    <div>
                      <p className="font-semibold text-white">{server.name}</p>
                      <p className="font-mono text-[11px] text-slate-400">
                        127.0.0.1:{server.port}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`font-mono text-[11px] font-semibold ${
                      isOnline
                        ? "text-emerald-400"
                        : isOffline
                        ? "text-rose-400"
                        : "text-slate-400"
                    }`}
                  >
                    {isOffline ? "OFFLINE (Skipped)" : status}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Viva Explanation Strip */}
        <div className="mt-5 pt-4 border-t border-[#1a2742] grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="rounded-lg bg-[#091121] border border-[#1a2742] px-3.5 py-2.5">
            <span className="font-semibold text-sky-400">1. Client Request: </span>
            <span className="text-slate-400">
              Client opens a TCP socket to <span className="font-mono text-slate-200">127.0.0.1:9000</span>.
            </span>
          </div>
          <div className="rounded-lg bg-[#091121] border border-[#1a2742] px-3.5 py-2.5">
            <span className="font-semibold text-sky-400">2. Round Robin &amp; Failover: </span>
            <span className="text-slate-400">
              LB forwards evenly to online backends (<span className="font-mono text-slate-200">9001–9003</span>) and skips failed nodes.
            </span>
          </div>
          <div className="rounded-lg bg-[#091121] border border-[#1a2742] px-3.5 py-2.5">
            <span className="font-semibold text-sky-400">3. Persistence: </span>
            <span className="text-slate-400">
              Every request and health transition is saved to SQLite WAL via Python/Flask.
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
