"use client";

export default function ServerStatusCards({
  servers,
  distribution,
  actionLoading,
  actionError,
  apiDisconnected,
  onStartServer,
  onStopServer,
}) {
  const countsByServer = {};
  let totalDistributed = 0;
  (distribution || []).forEach((item) => {
    countsByServer[item.server] = item.requests;
    totalDistributed += item.requests || 0;
  });

  const fallbackServers = [
    { id: 1, name: "Server 1", ip: "127.0.0.1", port: 9001, status: "UNKNOWN" },
    { id: 2, name: "Server 2", ip: "127.0.0.1", port: 9002, status: "UNKNOWN" },
    { id: 3, name: "Server 3", ip: "127.0.0.1", port: 9003, status: "UNKNOWN" },
  ];

  const items = servers && servers.length > 0 ? servers : fallbackServers;

  return (
    <section id="servers" aria-label="Backend Servers">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 mb-5">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <span className="h-4 w-1 rounded-full bg-sky-500 shrink-0" />
            <h2 className="text-base font-semibold tracking-tight text-white">
              Backend Servers
            </h2>
          </div>
          <p className="text-xs text-slate-400 pl-3.5">
            Three TCP backend instances — live health, request distribution, and Start/Stop controls
          </p>
        </div>

        {actionError && (
          <div className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2 shrink-0">
            {actionError}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {items.map((server) => {
          const effectiveStatus = apiDisconnected ? "UNKNOWN" : server.status;
          const isOnline = effectiveStatus === "ONLINE";
          const isOffline = effectiveStatus === "OFFLINE";
          const isBusy = actionLoading === server.id;
          const rawHandled = countsByServer[server.name] ?? 0;
          const handled = apiDisconnected ? "—" : rawHandled.toLocaleString();
          const sharePct =
            !apiDisconnected && totalDistributed > 0
              ? Math.round((rawHandled / totalDistributed) * 100)
              : 0;

          return (
            <div
              key={server.id}
              className={`rounded-xl bg-[#0c162b] border shadow-sm transition-colors duration-200 ${
                isOnline
                  ? "border-emerald-500/30 hover:border-emerald-500/45"
                  : isOffline
                  ? "border-rose-500/30 hover:border-rose-500/45"
                  : "border-[#1b2b48]"
              }`}
            >
              {/* Card Header */}
              <div
                className={`px-5 py-4 flex items-center justify-between gap-3 border-b ${
                  isOnline
                    ? "border-emerald-500/15"
                    : isOffline
                    ? "border-rose-500/15"
                    : "border-[#1b2b48]"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 border ${
                      isOnline
                        ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-400"
                        : isOffline
                        ? "bg-rose-500/10 border-rose-500/25 text-rose-400"
                        : "bg-[#091224] border-[#1b2b48] text-slate-500"
                    }`}
                  >
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.75}
                        d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01"
                      />
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-white leading-tight">
                      {server.name}
                    </h3>
                    <p className="text-xs font-mono text-slate-400 mt-0.5">
                      {server.ip || server.host}:{server.port}
                    </p>
                  </div>
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold border shrink-0 ${
                    isOnline
                      ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/25"
                      : isOffline
                      ? "bg-rose-500/10 text-rose-300 border-rose-500/25"
                      : "bg-slate-700/20 text-slate-300 border-slate-600/30"
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full shrink-0 ${
                      isOnline
                        ? "bg-emerald-400 dot-pulse"
                        : isOffline
                        ? "bg-rose-400"
                        : "bg-slate-400"
                    }`}
                  />
                  {effectiveStatus}
                </span>
              </div>

              {/* Metadata & Traffic Share */}
              <div className="px-5 py-4 space-y-2.5 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">IP Address</span>
                  <span className="font-mono text-slate-200">
                    {server.ip || server.host}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">TCP Port</span>
                  <span className="font-mono text-slate-200">{server.port}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Requests Handled</span>
                  <span className="font-mono font-bold text-sky-400 tabular-nums">
                    {handled}
                    {!apiDisconnected && totalDistributed > 0 && (
                      <span className="text-slate-500 font-normal ml-1.5">
                        ({sharePct}%)
                      </span>
                    )}
                  </span>
                </div>

                {/* Proportional Load Bar */}
                <div className="h-1.5 w-full rounded-full bg-[#070d19] border border-[#1a2944] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isOffline ? "bg-rose-500/50" : "bg-sky-500"
                    }`}
                    style={{ width: `${sharePct}%` }}
                  />
                </div>

                <div className="flex justify-between items-center pt-0.5">
                  <span className="text-slate-400">Last Checked</span>
                  <span className="font-mono text-slate-300 tabular-nums">
                    {apiDisconnected ? "—" : server.last_checked || "—"}
                  </span>
                </div>
              </div>

              {/* Start / Stop Controls */}
              <div className="px-5 pb-5 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onStartServer(server.id)}
                  disabled={apiDisconnected || isOnline || isBusy}
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    !apiDisconnected && !isOnline && !isBusy
                      ? "bg-emerald-700 hover:bg-emerald-600 text-white"
                      : "bg-[#091224] text-slate-500 border border-[#1b2b48] cursor-not-allowed"
                  }`}
                >
                  <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M6.3 2.841A1.5 1.5 0 004 4.11V15.89a1.5 1.5 0 002.3 1.269l9.344-5.89a1.5 1.5 0 000-2.538L6.3 2.84z" />
                  </svg>
                  {isBusy && !isOnline ? "Starting…" : "Start"}
                </button>

                <button
                  type="button"
                  onClick={() => onStopServer(server.id)}
                  disabled={apiDisconnected || !isOnline || isBusy}
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    !apiDisconnected && isOnline && !isBusy
                      ? "bg-rose-700 hover:bg-rose-600 text-white"
                      : "bg-[#091224] text-slate-500 border border-[#1b2b48] cursor-not-allowed"
                  }`}
                >
                  <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                    <rect x="5" y="5" width="10" height="10" rx="1.5" />
                  </svg>
                  {isBusy && isOnline ? "Stopping…" : "Stop"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
