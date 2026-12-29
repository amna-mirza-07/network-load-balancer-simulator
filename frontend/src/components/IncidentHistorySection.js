"use client";

export default function IncidentHistorySection({
  servers,
  incidents,
  apiDisconnected,
}) {
  const offlineServers = !apiDisconnected
    ? (servers || []).filter((s) => s.status === "OFFLINE")
    : [];
  const onlineCount = !apiDisconnected
    ? (servers || []).filter((s) => s.status === "ONLINE").length
    : 0;

  return (
    <section id="incidents" aria-label="Failure Detection & Incident History">
      <div className="mb-5">
        <div className="flex items-center gap-2.5 mb-1">
          <span className="h-4 w-1 rounded-full bg-rose-400 shrink-0" />
          <h2 className="text-base font-semibold tracking-tight text-white">
            Failure Detection &amp; Incident History
          </h2>
        </div>
        <p className="text-xs text-zinc-400 pl-3.5">
          Actual detected backend failures, failover actions, and recovery timeline
        </p>
      </div>

      {/* Concise 1-2 line Active Failure Cards */}
      {offlineServers.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
          {offlineServers.map((srv) => (
            <div
              key={srv.id}
              className="rounded-xl bg-rose-500/[0.08] border border-rose-500/35 p-4 text-xs space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-rose-300">
                  {srv.name} Offline
                </span>
                <span className="font-mono text-[10px] text-zinc-400">
                  {srv.last_checked}
                </span>
              </div>
              <p className="text-zinc-200">
                {srv.name} is offline. {srv.failure_reason || "Connection refused."}
              </p>
              <p className="text-emerald-300">
                {onlineCount > 0
                  ? "Requests redirected to available servers."
                  : "No healthy backend servers available."}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Incident History Table */}
      <div className="overflow-x-auto rounded-xl bg-[#0b110e] border border-[#1a2a22] shadow-sm">
        <table className="min-w-full divide-y divide-[#17241d] text-left text-xs">
          <thead className="bg-[#050807]">
            <tr>
              {["Timestamp", "Server", "Event", "Reason", "LB Response", "Failover"].map(
                (col) => (
                  <th
                    key={col}
                    className="px-4 py-3 text-[11px] font-semibold uppercase tracking-widest text-zinc-400 whitespace-nowrap"
                  >
                    {col}
                  </th>
                )
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#17241d]">
            {!incidents || incidents.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-zinc-500">
                  No failure or recovery incidents recorded yet.
                </td>
              </tr>
            ) : (
              incidents.map((inc) => {
                const isCrit = inc.severity === "CRITICAL" || inc.event_type === "FAILURE";
                const isRes = inc.severity === "RESOLVED" || inc.event_type === "RECOVERY";

                return (
                  <tr key={inc.id} className="hover:bg-[#0f1914] transition-colors">
                    <td className="px-4 py-2.5 font-mono text-zinc-400 whitespace-nowrap tabular-nums">
                      {inc.timestamp}
                    </td>
                    <td className="px-4 py-2.5 font-mono font-semibold text-white whitespace-nowrap">
                      {inc.server_name}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold border ${
                          isCrit
                            ? "bg-rose-500/10 text-rose-300 border-rose-500/30"
                            : isRes
                            ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
                            : "bg-amber-500/10 text-amber-300 border-amber-500/30"
                        }`}
                      >
                        {inc.event_type}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-zinc-200 max-w-xs truncate">
                      {inc.reason}
                    </td>
                    <td className="px-4 py-2.5 text-zinc-400 max-w-xs truncate">
                      {inc.lb_response}
                    </td>
                    <td className="px-4 py-2.5 font-mono whitespace-nowrap">
                      <span
                        className={
                          inc.failover_status === "SUCCESS" || inc.failover_status === "RESOLVED"
                            ? "text-emerald-400 font-semibold"
                            : inc.failover_status === "FAILED"
                            ? "text-rose-400 font-semibold"
                            : "text-amber-300"
                        }
                      >
                        {inc.failover_status}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
