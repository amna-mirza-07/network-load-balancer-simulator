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
  const distByServer = {};
  let totalDistributed = 0;
  (distribution || []).forEach((item) => {
    distByServer[item.server] = item;
    totalDistributed += item.requests || 0;
  });

  const fallbackServers = [
    { id: 1, name: "Server 1", ip: "127.0.0.1", port: 9001, status: "UNKNOWN", health_state: "UNKNOWN", workload_status: "Unavailable" },
    { id: 2, name: "Server 2", ip: "127.0.0.1", port: 9002, status: "UNKNOWN", health_state: "UNKNOWN", workload_status: "Unavailable" },
    { id: 3, name: "Server 3", ip: "127.0.0.1", port: 9003, status: "UNKNOWN", health_state: "UNKNOWN", workload_status: "Unavailable" },
  ];

  const items = servers && servers.length > 0 ? servers : fallbackServers;

  return (
    <section id="servers" aria-label="Backend Servers">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 mb-5">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <span className="h-4 w-1 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.7)] shrink-0" />
            <h2 className="text-base font-semibold tracking-tight text-white">
              Backend Servers
            </h2>
          </div>
          <p className="text-xs text-zinc-400 pl-3.5">
            Live health, workload status, response latency, and Start/Stop controls for Ports 9001–9003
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
          const isBusy = actionLoading === server.id;
          const rawState = apiDisconnected
            ? "UNKNOWN"
            : isBusy && server.status === "OFFLINE"
            ? "RECOVERING"
            : server.health_state || server.status;

          const workload = apiDisconnected
            ? "Unknown"
            : server.workload_status || (rawState === "OFFLINE" ? "Unavailable" : "Healthy");

          const isOnline = rawState === "ONLINE";
          const isRecovering = rawState === "RECOVERING";
          const isOffline = rawState === "OFFLINE";
          const isHighOrOverload =
            isOnline && (workload === "High Load" || workload === "Overloaded");

          const distEntry = distByServer[server.name] || {};
          const rawHandled = server.requests_handled ?? distEntry.requests ?? 0;
          const handled = apiDisconnected ? "—" : rawHandled.toLocaleString();
          const sharePct =
            !apiDisconnected && totalDistributed > 0
              ? Math.round((rawHandled / totalDistributed) * 100)
              : 0;

          const latencyMs =
            server.response_time_ms ??
            server.probe_latency_ms ??
            distEntry.avg_response_time_ms;
          const lastActivity = server.last_activity || distEntry.last_activity || null;

          const healthLabel = isOffline
            ? server.failure_reason || "Connection refused."
            : isRecovering
            ? "Recovering…"
            : isHighOrOverload
            ? `${workload} (Active)`
            : isOnline
            ? "Healthy (OK)"
            : "Unknown";

          return (
            <div
              key={server.id}
              className={`rounded-xl bg-[#0b110e] border shadow-sm transition-all duration-200 ${
                isOffline
                  ? "border-rose-500/40"
                  : isRecovering || isHighOrOverload
                  ? "border-amber-500/50 shadow-[0_0_16px_rgba(245,158,11,0.12)]"
                  : isOnline
                  ? "border-emerald-500/35 shadow-[0_0_16px_rgba(16,185,129,0.08)] hover:border-emerald-400/55"
                  : "border-[#1a2a22]"
              }`}
            >
              {/* Card Header */}
              <div
                className={`px-5 py-4 flex items-center justify-between gap-3 border-b ${
                  isOffline
                    ? "border-rose-500/15"
                    : isRecovering || isHighOrOverload
                    ? "border-amber-500/20"
                    : isOnline
                    ? "border-emerald-500/15"
                    : "border-[#1a2a22]"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 border ${
                      isOffline
                        ? "bg-rose-500/10 border-rose-500/25 text-rose-400"
                        : isRecovering || isHighOrOverload
                        ? "bg-amber-500/10 border-amber-500/30 text-amber-300"
                        : isOnline
                        ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                        : "bg-[#070b09] border-[#1a2a22] text-zinc-500"
                    }`}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.75}
                        d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01"
                      />
                    </svg>
                  </div>

                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-white leading-tight truncate">
                      {server.name} &ndash; Port {server.port}
                    </h3>
                    <p className="text-xs font-mono text-zinc-400 mt-0.5">
                      {server.ip || server.host}:{server.port}
                    </p>
                  </div>
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold border shrink-0 ${
                    isOffline
                      ? "bg-rose-500/10 text-rose-300 border-rose-500/30"
                      : isRecovering
                      ? "bg-amber-500/10 text-amber-300 border-amber-500/30"
                      : isHighOrOverload
                      ? "bg-amber-500/10 text-amber-300 border-amber-500/35"
                      : isOnline
                      ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
                      : "bg-zinc-800 text-zinc-300 border-zinc-700"
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full shrink-0 ${
                      isOffline
                        ? "bg-rose-400"
                        : isRecovering || isHighOrOverload
                        ? "bg-amber-400 dot-pulse"
                        : isOnline
                        ? "bg-emerald-400 dot-pulse"
                        : "bg-zinc-400"
                    }`}
                  />
                  {isHighOrOverload ? workload.toUpperCase() : rawState}
                </span>
              </div>

              {/* Telemetry Fields */}
              <div className="px-5 py-4 space-y-2.5 text-xs">
                <div className="flex justify-between items-center gap-2">
                  <span className="text-zinc-400 shrink-0">Health Status</span>
                  <span
                    className={`font-medium text-right truncate ${
                      isOffline
                        ? "text-rose-300"
                        : isRecovering || isHighOrOverload
                        ? "text-amber-300"
                        : isOnline
                        ? "text-emerald-300"
                        : "text-zinc-400"
                    }`}
                    title={healthLabel}
                  >
                    {healthLabel}
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-zinc-400">Port Number</span>
                  <span className="font-mono text-zinc-200 tabular-nums">
                    TCP {server.port}
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-zinc-400">Requests Handled</span>
                  <span className="font-mono font-bold text-emerald-400 tabular-nums">
                    {handled}
                    {!apiDisconnected && totalDistributed > 0 && (
                      <span className="text-zinc-500 font-normal ml-1.5">
                        ({sharePct}%)
                      </span>
                    )}
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-zinc-400">Response Time</span>
                  <span className="font-mono text-emerald-300 tabular-nums">
                    {apiDisconnected || latencyMs == null
                      ? "—"
                      : `${Number(latencyMs).toFixed(2)} ms`}
                  </span>
                </div>

                <div className="h-1.5 w-full rounded-full bg-[#050807] border border-[#17241d] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isOffline
                        ? "bg-rose-500/50"
                        : isRecovering || isHighOrOverload
                        ? "bg-amber-400"
                        : "bg-emerald-500"
                    }`}
                    style={{ width: `${sharePct}%` }}
                  />
                </div>

                <div className="flex justify-between items-center pt-0.5">
                  <span className="text-zinc-400">Last Activity</span>
                  <span className="font-mono text-zinc-300 tabular-nums">
                    {apiDisconnected ? "—" : lastActivity || "No traffic yet"}
                  </span>
                </div>
              </div>

              {/* Start / Stop Controls */}
              <div className="px-5 pb-5 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onStartServer(server.id)}
                  disabled={apiDisconnected || server.status === "ONLINE" || isBusy}
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    !apiDisconnected && server.status !== "ONLINE" && !isBusy
                      ? "bg-emerald-600 hover:bg-emerald-500 text-black"
                      : "bg-[#070b09] text-zinc-500 border border-[#1a2a22] cursor-not-allowed"
                  }`}
                >
                  <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M6.3 2.841A1.5 1.5 0 004 4.11V15.89a1.5 1.5 0 002.3 1.269l9.344-5.89a1.5 1.5 0 000-2.538L6.3 2.84z" />
                  </svg>
                  {isBusy && server.status !== "ONLINE" ? "Starting…" : "Start"}
                </button>

                <button
                  type="button"
                  onClick={() => onStopServer(server.id)}
                  disabled={apiDisconnected || server.status !== "ONLINE" || isBusy}
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    !apiDisconnected && server.status === "ONLINE" && !isBusy
                      ? "bg-rose-700 hover:bg-rose-600 text-white"
                      : "bg-[#070b09] text-zinc-500 border border-[#1a2a22] cursor-not-allowed"
                  }`}
                >
                  <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                    <rect x="5" y="5" width="10" height="10" rx="1.5" />
                  </svg>
                  {isBusy && server.status === "ONLINE" ? "Stopping…" : "Stop"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
