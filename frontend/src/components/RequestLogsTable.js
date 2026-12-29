"use client";

export default function RequestLogsTable({
  logs,
  totalLogs,
  limit,
  offset,
  statusFilter,
  serverFilter,
  searchQuery,
  isLoading,
  onLimitChange,
  onOffsetChange,
  onStatusFilterChange,
  onServerFilterChange,
  onSearchChange,
  onRefresh,
}) {
  const safeTotal = totalLogs ?? (logs ? logs.length : 0);
  const currentPage = Math.floor(offset / limit) + 1;
  const totalPages = Math.max(1, Math.ceil(safeTotal / limit));
  const hasPrev = offset > 0;
  const hasNext = offset + limit < safeTotal;

  return (
    <section id="logs" aria-label="Live Network Activity Logs">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <span className="h-4 w-1 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.7)] shrink-0" />
            <h2 className="text-base font-semibold tracking-tight text-white">
              Live Network Activity Logs
            </h2>
          </div>
          <p className="text-xs text-zinc-400 pl-3.5">
            Searchable, filterable SQLite log of TCP requests and backend responses
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#0b110e] border border-[#1a2a22] text-zinc-300 hover:text-white hover:border-emerald-500/50 transition-colors shrink-0"
        >
          Refresh Logs
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="rounded-xl bg-[#0b110e] border border-[#1a2a22] p-3.5 mb-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 text-xs">
        <div className="lg:col-span-5">
          <input
            id="log-search"
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by ID, message, response, server, or IP…"
            className="w-full rounded-lg bg-[#050807] border border-[#1a2a22] focus:border-emerald-500 focus:outline-none px-3 py-2 text-xs text-white placeholder-zinc-500"
          />
        </div>

        <div className="lg:col-span-2">
          <select
            id="log-status-filter"
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value)}
            className="w-full rounded-lg bg-[#050807] border border-[#1a2a22] text-zinc-200 px-3 py-2 focus:border-emerald-500 focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="SUCCESS">SUCCESS only</option>
            <option value="FAILED">FAILED only</option>
          </select>
        </div>

        <div className="lg:col-span-3">
          <select
            id="log-server-filter"
            value={serverFilter}
            onChange={(e) => onServerFilterChange(e.target.value)}
            className="w-full rounded-lg bg-[#050807] border border-[#1a2a22] text-zinc-200 px-3 py-2 focus:border-emerald-500 focus:outline-none"
          >
            <option value="ALL">All Servers</option>
            <option value="Server 1">Server 1 (:9001)</option>
            <option value="Server 2">Server 2 (:9002)</option>
            <option value="Server 3">Server 3 (:9003)</option>
            <option value="None">None (Failed)</option>
          </select>
        </div>

        <div className="lg:col-span-2">
          <select
            id="log-limit"
            value={limit}
            onChange={(e) => onLimitChange(Number(e.target.value))}
            className="w-full rounded-lg bg-[#050807] border border-[#1a2a22] text-zinc-200 px-3 py-2 focus:border-emerald-500 focus:outline-none"
          >
            <option value={10}>10 / page</option>
            <option value={25}>25 / page</option>
            <option value={50}>50 / page</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl bg-[#0b110e] border border-[#1a2a22] shadow-sm">
        <table className="min-w-full divide-y divide-[#17241d] text-left text-xs">
          <thead className="bg-[#050807]">
            <tr>
              {[
                "Request ID",
                "Timestamp",
                "Assigned Server",
                "Status",
                "Response Time",
                "Response Message",
              ].map((col) => (
                <th
                  key={col}
                  className="px-4 py-3 text-[11px] font-semibold uppercase tracking-widest text-zinc-400 whitespace-nowrap"
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#17241d]">
            {isLoading ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-zinc-500">
                  Loading network activity logs…
                </td>
              </tr>
            ) : !logs || logs.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-zinc-500">
                  No matching request logs found.
                </td>
              </tr>
            ) : (
              logs.map((log, idx) => {
                const isSuccess = log.status === "SUCCESS";
                const isEven = idx % 2 === 0;
                return (
                  <tr
                    key={log.id}
                    className={`transition-colors hover:bg-[#0f1914] ${
                      isEven ? "bg-transparent" : "bg-[#070b09]/60"
                    }`}
                  >
                    <td className="px-4 py-3 font-mono text-zinc-300 whitespace-nowrap tabular-nums">
                      <span className="text-zinc-500">#</span>
                      {log.id}
                    </td>

                    <td className="px-4 py-3 font-mono text-zinc-400 whitespace-nowrap tabular-nums">
                      {log.timestamp}
                    </td>

                    <td className="px-4 py-3 font-mono whitespace-nowrap">
                      {log.selected_server && log.selected_server !== "None" ? (
                        <span className="text-emerald-400 font-semibold">
                          {log.selected_server}
                        </span>
                      ) : (
                        <span className="text-zinc-500">None</span>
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

                    <td className="px-4 py-3 font-mono text-emerald-300 whitespace-nowrap tabular-nums">
                      {log.response_time_ms != null
                        ? `${Number(log.response_time_ms).toFixed(2)} ms`
                        : "—"}
                    </td>

                    <td
                      className="px-4 py-3 font-mono text-zinc-300 max-w-[280px] truncate"
                      title={`${log.request_message || ""} → ${log.response}`}
                    >
                      {log.response}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="mt-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-zinc-400">
        <p className="font-mono tabular-nums">
          Showing {safeTotal === 0 ? 0 : offset + 1}–{Math.min(offset + logs.length, safeTotal)}{" "}
          of {safeTotal} matching entries
        </p>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!hasPrev}
            onClick={() => onOffsetChange(Math.max(0, offset - limit))}
            className="px-3 py-1.5 rounded-lg bg-[#0b110e] border border-[#1a2a22] text-zinc-200 hover:border-emerald-500/50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            Previous
          </button>
          <span className="font-mono text-zinc-300 tabular-nums px-2">
            Page {currentPage} / {totalPages}
          </span>
          <button
            type="button"
            disabled={!hasNext}
            onClick={() => onOffsetChange(offset + limit)}
            className="px-3 py-1.5 rounded-lg bg-[#0b110e] border border-[#1a2a22] text-zinc-200 hover:border-emerald-500/50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            Next
          </button>
        </div>
      </div>
    </section>
  );
}
