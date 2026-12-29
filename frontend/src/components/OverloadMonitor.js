"use client";

import { useEffect, useState } from "react";

export default function OverloadMonitor({
  config,
  liveBatch,
  servers,
  apiDisconnected,
  onSaveConfig,
}) {
  const [formState, setFormState] = useState({
    high_load_queue_threshold: 6,
    overload_queue_threshold: 18,
    high_load_latency_ms: 60,
    overload_latency_ms: 150,
    max_queue_limit: 50,
    excess_policy: "REJECT_EXCESS",
    worker_concurrency: 3,
  });
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState(null);

  useEffect(() => {
    if (config) {
      setFormState({
        high_load_queue_threshold: config.high_load_queue_threshold ?? 6,
        overload_queue_threshold: config.overload_queue_threshold ?? 18,
        high_load_latency_ms: config.high_load_latency_ms ?? 60,
        overload_latency_ms: config.overload_latency_ms ?? 150,
        max_queue_limit: config.max_queue_limit ?? 50,
        excess_policy: config.excess_policy ?? "REJECT_EXCESS",
        worker_concurrency: config.worker_concurrency ?? 3,
      });
    }
  }, [config]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveMsg(null);
    try {
      await onSaveConfig({
        high_load_queue_threshold: Number(formState.high_load_queue_threshold),
        overload_queue_threshold: Number(formState.overload_queue_threshold),
        high_load_latency_ms: Number(formState.high_load_latency_ms),
        overload_latency_ms: Number(formState.overload_latency_ms),
        max_queue_limit: Number(formState.max_queue_limit),
        excess_policy: formState.excess_policy,
        worker_concurrency: Number(formState.worker_concurrency),
      });
      setSaveMsg("Thresholds updated.");
    } catch (err) {
      setSaveMsg(err.message || "Failed to update thresholds.");
    } finally {
      setSaving(false);
    }
  };

  const incoming = liveBatch?.totalCount ?? 0;
  const processing = liveBatch?.processing ?? 0;
  const waiting = liveBatch?.waiting ?? 0;
  const queueLength = liveBatch?.queue_length ?? 0;
  const completed = liveBatch?.completed ?? 0;
  const failed = liveBatch?.failed ?? 0;
  const avgMs = liveBatch?.avg_response_time_ms;
  const maxQueue = liveBatch?.max_queue_limit ?? formState.max_queue_limit;
  const anyServerOnline = (servers || []).some((s) => s.status === "ONLINE");
  const workloadStatus = !anyServerOnline && !apiDisconnected
    ? "Unavailable"
    : liveBatch?.workload_status || "Healthy";

  const warnings = liveBatch?.warnings || [];

  const statusTone =
    workloadStatus === "Unavailable"
      ? "bg-rose-500/10 text-rose-300 border-rose-500/35"
      : workloadStatus === "Overloaded"
      ? "bg-rose-500/10 text-rose-300 border-rose-500/35"
      : workloadStatus === "High Load"
      ? "bg-amber-500/10 text-amber-300 border-amber-500/35"
      : "bg-emerald-500/10 text-emerald-300 border-emerald-500/35";

  const queuePct = maxQueue > 0 ? Math.min(100, Math.round((queueLength / maxQueue) * 100)) : 0;

  return (
    <section id="overload" aria-label="Server Overloading & Queue Monitor">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-5">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <span className="h-4 w-1 rounded-full bg-amber-400 shrink-0" />
            <h2 className="text-base font-semibold tracking-tight text-white">
              Server Overloading &amp; Controlled Queue
            </h2>
          </div>
          <p className="text-xs text-zinc-400 pl-3.5">
            Live queue depth, response-time thresholds, and excess-request policy
          </p>
        </div>

        <span className={`px-3 py-1 rounded-lg text-xs font-semibold border ${statusTone}`}>
          Workload: {workloadStatus}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Live Queue & Workload Metrics */}
        <div className="lg:col-span-7 rounded-xl bg-[#0b110e] border border-[#1a2a22] p-5 shadow-sm space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            {[
              { label: "Incoming", val: incoming, cls: "text-white" },
              { label: "Processing", val: processing, cls: "text-emerald-400" },
              { label: "Waiting", val: waiting, cls: waiting >= formState.overload_queue_threshold ? "text-rose-400" : waiting >= formState.high_load_queue_threshold ? "text-amber-300" : "text-zinc-200" },
              { label: "Completed", val: completed, cls: "text-emerald-400" },
              { label: "Failed / Dropped", val: failed, cls: "text-rose-400" },
              { label: "Queue Length", val: `${queueLength} / ${maxQueue}`, cls: "text-amber-300" },
              { label: "Actual Latency", val: avgMs != null ? `${avgMs} ms` : "—", cls: "text-emerald-300" },
              { label: "Excess Policy", val: formState.excess_policy === "REJECT_EXCESS" ? "Reject 503" : "Wait", cls: "text-zinc-200" },
            ].map((m) => (
              <div
                key={m.label}
                className="rounded-lg bg-[#050807] border border-[#17241d] p-3"
              >
                <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                  {m.label}
                </p>
                <p className={`text-lg font-bold font-mono mt-1 tabular-nums ${m.cls}`}>
                  {m.val}
                </p>
              </div>
            ))}
          </div>

          {/* Queue Capacity Progress Bar */}
          <div className="rounded-lg bg-[#050807] border border-[#17241d] p-3.5">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="text-zinc-400">Controlled Queue Utilization</span>
              <span className="font-mono text-emerald-300 tabular-nums">{queuePct}%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#0d1411] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-200 ${
                  queuePct >= 80
                    ? "bg-rose-500"
                    : queuePct >= 40
                    ? "bg-amber-400"
                    : "bg-emerald-500"
                }`}
                style={{ width: `${queuePct}%` }}
              />
            </div>
          </div>

          {/* Concise 1-2 line warnings */}
          {warnings.length > 0 && (
            <div className="space-y-2">
              {warnings.map((w, idx) => (
                <div
                  key={idx}
                  className="rounded-lg bg-amber-500/10 border border-amber-500/30 px-3 py-2 text-xs text-amber-200"
                >
                  {w}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Configurable Thresholds Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 rounded-xl bg-[#0b110e] border border-[#1a2a22] p-5 shadow-sm space-y-3 text-xs"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">
              Configurable Thresholds &amp; Queue Limit
            </h3>
            {saveMsg && <span className="text-emerald-400 font-mono">{saveMsg}</span>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-zinc-400 mb-1">High Load Queue</label>
              <input
                type="number"
                min={1}
                max={200}
                value={formState.high_load_queue_threshold}
                onChange={(e) =>
                  setFormState({ ...formState, high_load_queue_threshold: e.target.value })
                }
                className="w-full rounded-lg bg-[#050807] border border-[#1a2a22] px-3 py-2 font-mono text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-zinc-400 mb-1">Overload Queue</label>
              <input
                type="number"
                min={2}
                max={300}
                value={formState.overload_queue_threshold}
                onChange={(e) =>
                  setFormState({ ...formState, overload_queue_threshold: e.target.value })
                }
                className="w-full rounded-lg bg-[#050807] border border-[#1a2a22] px-3 py-2 font-mono text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-zinc-400 mb-1">High Load Latency (ms)</label>
              <input
                type="number"
                min={5}
                max={5000}
                value={formState.high_load_latency_ms}
                onChange={(e) =>
                  setFormState({ ...formState, high_load_latency_ms: e.target.value })
                }
                className="w-full rounded-lg bg-[#050807] border border-[#1a2a22] px-3 py-2 font-mono text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-zinc-400 mb-1">Overload Latency (ms)</label>
              <input
                type="number"
                min={10}
                max={10000}
                value={formState.overload_latency_ms}
                onChange={(e) =>
                  setFormState({ ...formState, overload_latency_ms: e.target.value })
                }
                className="w-full rounded-lg bg-[#050807] border border-[#1a2a22] px-3 py-2 font-mono text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-zinc-400 mb-1">Queue Limit</label>
              <input
                type="number"
                min={5}
                max={300}
                value={formState.max_queue_limit}
                onChange={(e) =>
                  setFormState({ ...formState, max_queue_limit: e.target.value })
                }
                className="w-full rounded-lg bg-[#050807] border border-[#1a2a22] px-3 py-2 font-mono text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-zinc-400 mb-1">Excess Policy</label>
              <select
                value={formState.excess_policy}
                onChange={(e) =>
                  setFormState({ ...formState, excess_policy: e.target.value })
                }
                className="w-full rounded-lg bg-[#050807] border border-[#1a2a22] px-3 py-2 text-white focus:border-emerald-500 focus:outline-none"
              >
                <option value="REJECT_EXCESS">Reject Excess (503)</option>
                <option value="THROTTLE_WAIT">Throttle &amp; Wait</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={apiDisconnected || saving}
            className="w-full px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-black transition-colors"
          >
            {saving ? "Saving…" : "Apply Thresholds"}
          </button>
        </form>
      </div>
    </section>
  );
}
