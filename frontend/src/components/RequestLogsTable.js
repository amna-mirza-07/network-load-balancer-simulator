"use client";

export default function RequestLogsTable({
  logs,
  limit,
  isLoading,
  onLimitChange,
  onRefresh,
}) {
  return (
    <section id="logs" aria-label="Request Logs">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-5">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <span className="h-4 w-1 rounded-full bg-sky-500 shrink-0" />
            <h2 className="text-base font-semibold tracking-tight text-white">
              Request Logs
            </h2>
          </div>
          <p className="text-xs text-slate-400 pl-3.5">
            Live SQLite history of routed TCP requests — newest first
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs shrink-0">
          <label htmlFor="log-limit" className="text-slate-400">
            Show rows:
          </label>
          <select
            id="log-limit"
            value={limit}
            onChange={(e) => onLimitChange(Number(e.target.value))}
            className="rounded-lg bg-[#0c162b] border border-[#1b2b48] text-slate-200 px-2.5 py-1.5 focus:border-sky-500 focus:outline-none transition-colors"
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0c162b] border border-[#1b2b48] text-slate-300 hover:text-white hover:border-sky-500/50 transition-colors"
            >
              <svg
                className="w-3.5 h-3.5"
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
              Refresh
            </button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl bg-[#0c162b] border border-[#1b2b48] shadow-sm">
        <table className="min-w-full divide-y divide-[#1a2944] text-left text-xs">
          <thead className="bg-[#070d19]">
            <tr>
              {["Request ID", "Timestamp", "Server Name", "Status"].map((col) => (
                <th
                  key={col}
                  className="px-4 py-3 text-[11px] font-semibold uppercase tracking-widest text-slate-400"
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1a2944]">
            {isLoading ? (
              <tr>
                <td colSpan={4} className="px-4 py-10 text-center text-slate-500">
                  Loading request logs…
                </td>
              </tr>
            ) : !logs || logs.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-10 text-center text-slate-500">
                  No requests logged yet. Use the Client Request Simulator above to generate TCP traffic.
                </td>
              </tr>
            ) : (
              logs.map((log, idx) => {
                const isSuccess = log.status === "SUCCESS";
                const isEven = idx % 2 === 0;
                return (
                  <tr
                    key={log.id}
                    className={`transition-colors hover:bg-[#11203d] ${
                      isEven ? "bg-transparent" : "bg-[#081020]/50"
                    }`}
                  >
                    <td className="px-4 py-3 font-mono text-slate-300 whitespace-nowrap tabular-nums">
                      <span className="text-slate-500">#</span>
                      {log.id}
                    </td>

                    <td className="px-4 py-3 font-mono text-slate-400 whitespace-nowrap tabular-nums">
                      {log.timestamp}
                    </td>

                    <td className="px-4 py-3 font-mono whitespace-nowrap">
                      {log.selected_server && log.selected_server !== "None" ? (
                        <span className="text-sky-400 font-semibold">
                          {log.selected_server}
                        </span>
                      ) : (
                        <span className="text-slate-500">None</span>
                      )}
                    </td>

                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md font-semibold border ${
                          isSuccess
                            ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/25"
                            : "bg-rose-500/10 text-rose-300 border-rose-500/25"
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

      {logs && logs.length > 0 && (
        <p className="mt-2.5 text-[11px] text-slate-500 text-right font-mono tabular-nums">
          Showing {logs.length} of last {limit} entries
        </p>
      )}
    </section>
  );
}
