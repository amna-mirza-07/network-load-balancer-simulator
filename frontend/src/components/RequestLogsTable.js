"use client";

export default function RequestLogsTable({
  logs,
  limit,
  isLoading,
  onLimitChange,
}) {
  return (
    <section id="logs" aria-label="Request Logs">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
        <div>
          <h2 className="text-base font-semibold text-white">Request Logs</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            SQLite audit trail of recent TCP requests (newest first)
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <label htmlFor="log-limit" className="text-slate-400">
            Show rows:
          </label>
          <select
            id="log-limit"
            value={limit}
            onChange={(e) => onLimitChange(Number(e.target.value))}
            className="rounded-lg bg-[#0f182d] border border-[#1d2d4e] text-slate-200 px-2.5 py-1.5 focus:border-sky-400 focus:outline-none"
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl bg-[#0f182d] border border-[#1d2d4e] shadow-sm">
        <table className="min-w-full divide-y divide-[#1a2742] text-left text-xs">
          <thead className="bg-[#091121] text-slate-400 uppercase tracking-wider text-[11px]">
            <tr>
              <th className="px-4 py-3 font-semibold">Request ID</th>
              <th className="px-4 py-3 font-semibold">Timestamp</th>
              <th className="px-4 py-3 font-semibold">Server Name</th>
              <th className="px-4 py-3 font-semibold">Message</th>
              <th className="px-4 py-3 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1a2742]">
            {isLoading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  Loading request logs...
                </td>
              </tr>
            ) : !logs || logs.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  No requests logged yet. Use the Request Simulator above to generate TCP traffic.
                </td>
              </tr>
            ) : (
              logs.map((log) => {
                const isSuccess = log.status === "SUCCESS";
                return (
                  <tr
                    key={log.id}
                    className="hover:bg-[#14203a] transition-colors"
                  >
                    <td className="px-4 py-3 font-mono text-slate-300 whitespace-nowrap">
                      #{log.id}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-400 whitespace-nowrap">
                      {log.timestamp}
                    </td>
                    <td className="px-4 py-3 font-mono whitespace-nowrap">
                      <span
                        className={
                          log.selected_server && log.selected_server !== "None"
                            ? "text-sky-400 font-semibold"
                            : "text-slate-500"
                        }
                      >
                        {log.selected_server || "None"}
                      </span>
                    </td>
                    <td
                      className="px-4 py-3 text-slate-300 max-w-[260px] truncate"
                      title={log.request_message || ""}
                    >
                      {log.request_message || "—"}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-semibold border ${
                          isSuccess
                            ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
                            : "bg-rose-500/10 text-rose-300 border-rose-500/30"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            isSuccess ? "bg-emerald-400" : "bg-rose-400"
                          }`}
                        />
                        {log.status}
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
