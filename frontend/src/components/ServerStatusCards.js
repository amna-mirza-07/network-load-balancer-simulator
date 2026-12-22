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
  let totalHandled = 0;
  (distribution || []).forEach((item) => {
    countsByServer[item.server] = item.requests;
    totalHandled += item.requests || 0;
  });

  const fallbackServers = [
    { id: 1, name: "Server 1", ip: "127.0.0.1", port: 9001, status: "UNKNOWN" },
    { id: 2, name: "Server 2", ip: "127.0.0.1", port: 9002, status: "UNKNOWN" },
    { id: 3, name: "Server 3", ip: "127.0.0.1", port: 9003, status: "UNKNOWN" },
  ];

  const items = servers && servers.length > 0 ? servers : fallbackServers;

  return (
    <section id="servers" aria-label="Backend Servers">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
        <div>
          <h2 className="text-base font-semibold text-white">
            Backend Servers
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            TCP worker nodes on ports 9001–9003 with live health monitoring and Start/Stop controls
          </p>
        </div>

        {actionError && (
          <div className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-1.5">
            {actionError}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {items.map((server) => {
          const effectiveStatus = apiDisconnected ? "UNKNOWN" : server.status;
          const isOnline = effectiveStatus === "ONLINE";
          const isUnknown = effectiveStatus === "UNKNOWN";
          const isBusy = actionLoading === server.id;
          const handledCount = apiDisconnected
            ? null
            : countsByServer[server.name] ?? 0;
          const sharePct =
            handledCount !== null && totalHandled > 0
              ? Math.round((handledCount / totalHandled) * 100)
              : 0;

          return (
            <div
              key={server.id}
              className={`rounded-xl bg-[#0f182d] border p-5 shadow-sm transition-colors ${
                isOnline
                  ? "border-[#1d2d4e]"
                  : isUnknown
                  ? "border-[#1d2d4e]"
                  : "border-rose-500/30"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-white">
                    {server.name}
                  </h3>
                  <p className="text-xs font-mono text-slate-400 mt-0.5">
                    {server.ip || server.host}:{server.port}
                  </p>
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border ${
                    isOnline
                      ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
                      : isUnknown
                      ? "bg-slate-700/30 text-slate-300 border-slate-600/40"
                      : "bg-rose-500/10 text-rose-300 border-rose-500/30"
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isOnline
                        ? "bg-emerald-400"
                        : isUnknown
                        ? "bg-slate-400"
                        : "bg-rose-400"
                    }`}
                  />
                  {effectiveStatus}
                </span>
              </div>

              <div className="mt-4 rounded-lg bg-[#091121] border border-[#1a2742] p-3.5 space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Listening Port</span>
                  <span className="font-mono font-medium text-slate-200">
                    TCP {server.port}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Requests Handled</span>
                  <span className="font-mono font-semibold text-sky-400">
                    {handledCount === null ? "—" : `${handledCount} (${sharePct}%)`}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#16223d] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-sky-400 transition-all duration-300"
                    style={{ width: `${sharePct}%` }}
                  />
                </div>
                <div className="flex justify-between pt-0.5">
                  <span className="text-slate-400">Last Health Check</span>
                  <span className="font-mono text-slate-300">
                    {apiDisconnected ? "—" : server.last_checked || "—"}
                  </span>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onStartServer(server.id)}
                  disabled={apiDisconnected || isOnline || isBusy}
                  className="px-3 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 disabled:bg-[#131e38] disabled:text-slate-500 disabled:border disabled:border-[#1d2d4e] disabled:cursor-not-allowed text-white transition-colors"
                >
                  {isBusy && !isOnline ? "Starting..." : "Start Server"}
                </button>
                <button
                  type="button"
                  onClick={() => onStopServer(server.id)}
                  disabled={apiDisconnected || !isOnline || isBusy}
                  className="px-3 py-2 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-500 disabled:bg-[#131e38] disabled:text-slate-500 disabled:border disabled:border-[#1d2d4e] disabled:cursor-not-allowed text-white transition-colors"
                >
                  {isBusy && isOnline ? "Stopping..." : "Stop Server"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
