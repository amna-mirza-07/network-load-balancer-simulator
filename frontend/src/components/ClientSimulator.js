"use client";

import { useState } from "react";
import { simulateRequest } from "../lib/api";

const BATCH_PRESETS = [9, 50, 100];
const BACKEND_NAMES = ["Server 1", "Server 2", "Server 3"];

export function LiveRoutingTrack({
  servers,
  liveBatch,
  apiDisconnected,
  animDurationSec = 0.75,
}) {
  const flowPhase = liveBatch?.phase || "idle";
  const activeServer = liveBatch?.activeServer;
  const activeSeq = liveBatch?.activeSeq ?? liveBatch?.currentIndex;

  const serverByName = {};
  (servers || []).forEach((s) => {
    serverByName[s.name] = s;
  });

  return (
    <div className="rounded-xl bg-[#050807] border border-[#1a2a22] p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`h-2 w-2 rounded-full ${
              liveBatch?.isRunning
                ? "bg-emerald-400 dot-pulse"
                : liveBatch?.phase === "completed"
                ? "bg-emerald-400"
                : "bg-zinc-500"
            }`}
          />
          <span className="text-xs font-semibold text-white">
            Real-Time Numbered Request Pipeline
          </span>
        </div>

        <span className="text-[11px] font-mono text-zinc-400 tabular-nums">
          {liveBatch?.isRunning
            ? `Processing #${liveBatch.currentIndex} of ${liveBatch.totalCount}…`
            : liveBatch?.phase === "completed"
            ? `Completed ${liveBatch.totalCount} TCP request(s)`
            : "Ready"}
        </span>
      </div>

      {/* Hop Animation Strip: Client -> Load Balancer -> Target Server */}
      <div className="grid grid-cols-1 md:grid-cols-11 gap-2 items-center text-xs">
        <div
          className={`md:col-span-2 rounded-lg border px-3 py-2 text-center transition-colors ${
            flowPhase === "to_lb"
              ? "bg-emerald-500/15 border-emerald-400 text-emerald-200"
              : "bg-[#0b110e] border-[#1a2a22] text-zinc-300"
          }`}
        >
          <p className="text-[10px] uppercase tracking-wider text-zinc-400">Source</p>
          <p className="font-semibold mt-0.5">Client</p>
        </div>

        <div className="md:col-span-1 relative h-7 flex items-center justify-center overflow-hidden">
          <div className="w-full h-[2px] bg-[#1a2a22]" />
          {flowPhase === "to_lb" && activeSeq && (
            <span
              key={`hop1-${liveBatch?.packetKey}`}
              style={{ animationDuration: `${animDurationSec}s` }}
              className="absolute left-0 px-1.5 py-0.5 rounded-full bg-emerald-400 text-black font-mono text-[10px] font-bold particle-hop shadow-[0_0_10px_rgba(16,185,129,0.85)]"
            >
              #{activeSeq}
            </span>
          )}
        </div>

        <div
          className={`md:col-span-3 rounded-lg border px-3 py-2 text-center transition-colors ${
            flowPhase === "to_lb" || flowPhase === "to_server"
              ? "bg-emerald-500/15 border-emerald-400 text-white shadow-[0_0_14px_rgba(16,185,129,0.18)]"
              : "bg-[#0b110e] border-emerald-500/35 text-zinc-200"
          }`}
        >
          <p className="text-[10px] uppercase tracking-wider text-emerald-400">
            Load Balancer (:9000)
          </p>
          <p className="font-mono text-[11px] text-emerald-300 mt-0.5">
            {liveBatch?.isRunning && activeServer
              ? `#${activeSeq} → ${activeServer}`
              : liveBatch?.isRunning
              ? "Round Robin Selecting…"
              : "Round Robin Active"}
          </p>
        </div>

        <div className="md:col-span-1 relative h-7 flex items-center justify-center overflow-hidden">
          <div className="w-full h-[2px] bg-[#1a2a22]" />
          {flowPhase === "to_server" && activeSeq && (
            <span
              key={`hop2-${liveBatch?.packetKey}`}
              style={{ animationDuration: `${animDurationSec}s` }}
              className="absolute left-0 px-1.5 py-0.5 rounded-full bg-emerald-400 text-black font-mono text-[10px] font-bold particle-hop shadow-[0_0_10px_rgba(16,185,129,0.85)]"
            >
              #{activeSeq}
            </span>
          )}
        </div>

        <div className="md:col-span-4 grid grid-cols-3 gap-2">
          {BACKEND_NAMES.map((name) => {
            const srv = serverByName[name];
            const state = apiDisconnected
              ? "UNKNOWN"
              : srv?.health_state || srv?.status || "ONLINE";
            const isOffline = state === "OFFLINE";
            const isActiveTarget = activeServer === name && flowPhase === "to_server";
            const bStats = liveBatch?.serverStats?.[name] || {
              received: 0,
              success: 0,
              failed: 0,
            };

            return (
              <div
                key={name}
                className={`rounded-lg border p-2 text-[11px] transition-all duration-200 ${
                  isOffline
                    ? "bg-rose-500/[0.06] border-rose-500/35"
                    : isActiveTarget
                    ? "bg-emerald-500/20 border-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.28)]"
                    : "bg-[#0b110e] border-[#1a2a22]"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-semibold text-white">
                    {name.replace("Server ", "S")}
                  </span>
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isOffline
                        ? "bg-rose-400"
                        : isActiveTarget
                        ? "bg-emerald-300 dot-pulse"
                        : "bg-emerald-500"
                    }`}
                  />
                </div>
                <p className="font-mono font-bold text-emerald-300 mt-1 tabular-nums">
                  {bStats.received} req
                </p>
                <p className="text-[10px] font-mono text-zinc-400">
                  {isOffline ? "OFFLINE" : `${bStats.success} ok`}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Server-Wise Request Assignments */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {BACKEND_NAMES.map((name) => {
          const srv = serverByName[name];
          const state = apiDisconnected
            ? "UNKNOWN"
            : srv?.health_state || srv?.status || "ONLINE";
          const isOffline = state === "OFFLINE";
          const isActiveTarget = activeServer === name && flowPhase === "to_server";
          const bStats = liveBatch?.serverStats?.[name] || {
            received: 0,
            success: 0,
            failed: 0,
            request_numbers: [],
            activeStatus: isOffline ? "UNAVAILABLE" : "IDLE",
          };
          const nums = bStats.request_numbers || [];

          return (
            <div
              key={name}
              className={`rounded-lg border p-3 text-xs transition-colors ${
                isOffline
                  ? "bg-rose-500/[0.05] border-rose-500/35"
                  : isActiveTarget
                  ? "bg-emerald-500/10 border-emerald-400/75"
                  : "bg-[#0b110e] border-[#1a2a22]"
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="font-semibold text-white">
                  {name}{" "}
                  <span className="font-mono text-zinc-400 font-normal">
                    :{srv?.port || (name === "Server 1" ? 9001 : name === "Server 2" ? 9002 : 9003)}
                  </span>
                </span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold border ${
                    isOffline
                      ? "bg-rose-500/10 text-rose-300 border-rose-500/30"
                      : isActiveTarget
                      ? "bg-emerald-500/20 text-emerald-200 border-emerald-400/50"
                      : "bg-emerald-500/10 text-emerald-300 border-emerald-500/25"
                  }`}
                >
                  {isOffline ? "UNAVAILABLE" : bStats.activeStatus || "IDLE"}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5 font-mono text-[11px] mb-2">
                <div className="rounded bg-[#050807] border border-[#17241d] px-2 py-1">
                  <span className="text-zinc-500 block text-[9px] uppercase">Recv</span>
                  <span className="text-emerald-300 font-bold tabular-nums">{bStats.received}</span>
                </div>
                <div className="rounded bg-[#050807] border border-[#17241d] px-2 py-1">
                  <span className="text-zinc-500 block text-[9px] uppercase">OK</span>
                  <span className="text-emerald-400 font-bold tabular-nums">{bStats.success}</span>
                </div>
                <div className="rounded bg-[#050807] border border-[#17241d] px-2 py-1">
                  <span className="text-zinc-500 block text-[9px] uppercase">Fail</span>
                  <span className="text-rose-400 font-bold tabular-nums">{bStats.failed}</span>
                </div>
              </div>

              <div className="rounded bg-[#050807] border border-[#17241d] px-2.5 py-1.5 min-h-[32px]">
                <span className="text-[10px] text-zinc-500 mr-1.5">Assigned:</span>
                {nums.length === 0 ? (
                  <span className="text-[11px] font-mono text-zinc-600">
                    {isOffline ? "Skipped (Offline)" : "—"}
                  </span>
                ) : (
                  <span className="text-[11px] font-mono text-emerald-300">
                    {nums.slice(0, 14).map((n) => `#${n}`).join(", ")}
                    {nums.length > 14 ? ` (+${nums.length - 14} more)` : ""}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function DistributionSummary({ liveBatch }) {
  if (!liveBatch || liveBatch.phase !== "completed") return null;

  const total = liveBatch.totalCount || 0;
  const succeeded = liveBatch.requests.filter((r) => r.status === "COMPLETED").length;
  const failed = liveBatch.requests.filter((r) => r.status === "FAILED").length;
  const timed = liveBatch.requests
    .map((r) => r.response_time_ms)
    .filter((v) => typeof v === "number");
  const avgMs =
    timed.length > 0
      ? (timed.reduce((a, b) => a + b, 0) / timed.length).toFixed(2)
      : null;

  const offlineSkipped = liveBatch.offlineSkippedServers || [];

  return (
    <div className="rounded-xl bg-[#08130e] border border-emerald-500/40 p-4 space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-white">
            Final Distribution Summary ({total} Requests)
          </h3>
          <p className="text-[11px] text-zinc-400">
            Actual backend assignments returned by Python Round Robin Load Balancer
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
          {avgMs && <span className="text-emerald-300">Avg {avgMs} ms</span>}
          <span className="text-emerald-400 font-semibold">{succeeded} COMPLETED</span>
          <span className="text-rose-400 font-semibold">{failed} FAILED</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {BACKEND_NAMES.map((name) => {
          const stat = liveBatch.serverStats?.[name] || { received: 0 };
          const pct = total > 0 ? ((stat.received / total) * 100).toFixed(1) : "0.0";
          const wasOffline = offlineSkipped.includes(name);

          return (
            <div
              key={name}
              className={`rounded-lg border px-3.5 py-2.5 ${
                wasOffline
                  ? "bg-rose-500/[0.06] border-rose-500/35"
                  : "bg-[#050807] border-[#1a2a22]"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-white">{name}</span>
                <span className="font-mono font-bold text-emerald-400 tabular-nums">
                  {stat.received} ({pct}%)
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full rounded-full bg-[#0b110e] overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    wasOffline ? "bg-rose-500/50" : "bg-emerald-500"
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {offlineSkipped.length > 0 && succeeded > 0 && (
        <p className="text-[11px] text-amber-300">
          {offlineSkipped.join(", ")} offline. Requests redirected to available servers.
        </p>
      )}
      {succeeded === 0 && failed > 0 && (
        <p className="text-[11px] text-rose-300">
          No healthy backend servers available.
        </p>
      )}
    </div>
  );
}

export function NumberedRequestGrid({ requests }) {
  if (!requests || requests.length === 0) return null;

  return (
    <div className="pt-4 border-t border-[#17241d]">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
          Numbered Request Stream ({requests.length})
        </h3>
        <span className="text-[11px] font-mono text-zinc-500">
          Pending / Processing / Completed / Failed
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 max-h-72 overflow-y-auto pr-1">
        {requests.slice(0, 120).map((req) => {
          const isComp = req.status === "COMPLETED";
          const isFail = req.status === "FAILED";
          const isProc = req.status === "PROCESSING" || req.status === "ROUTING";

          return (
            <div
              key={req.seq}
              className={`rounded-lg border p-2.5 text-xs transition-all duration-150 ${
                isProc
                  ? "bg-emerald-500/10 border-emerald-400/75"
                  : isComp
                  ? "bg-[#050807] border-emerald-500/25"
                  : isFail
                  ? "bg-rose-500/[0.06] border-rose-500/35"
                  : "bg-[#050807] border-[#17241d] opacity-70"
              }`}
            >
              <div className="flex items-center justify-between gap-1.5 mb-1">
                <span className="font-mono text-white font-semibold">
                  #{req.seq}
                  {req.request_id ? (
                    <span className="text-zinc-500 font-normal ml-1 text-[10px]">
                      (DB #{req.request_id})
                    </span>
                  ) : null}
                </span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold border ${
                    isProc
                      ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/40"
                      : isComp
                      ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/25"
                      : isFail
                      ? "bg-rose-500/10 text-rose-300 border-rose-500/25"
                      : "bg-zinc-900 text-zinc-400 border-zinc-700"
                  }`}
                >
                  {req.status === "WAITING" ? "PENDING" : req.status}
                </span>
              </div>

              <div className="flex items-center justify-between font-mono text-[11px]">
                <span
                  className={
                    req.selected_server && req.selected_server !== "None"
                      ? "text-emerald-400 font-semibold"
                      : "text-zinc-500"
                  }
                >
                  {req.selected_server || "Queued…"}
                </span>
                <span className="text-emerald-300 tabular-nums">
                  {req.response_time_ms != null
                    ? `${Number(req.response_time_ms).toFixed(2)} ms`
                    : "—"}
                </span>
              </div>

              <p className="font-mono text-[10px] text-zinc-500 truncate mt-1">
                {req.response || req.message}
              </p>
            </div>
          );
        })}
      </div>
      {requests.length > 120 && (
        <p className="text-[11px] font-mono text-zinc-500 mt-2">
          Showing first 120 cards in stream; all {requests.length} requests are recorded in SQLite.
        </p>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   Clean Reorganized Request Simulator (A. Single Request, B. Multiple Requests, C. Request Results)
───────────────────────────────────────────────────────────────────────── */

export default function ClientSimulator({
  servers,
  apiDisconnected,
  liveBatch,
  onStartLiveDispatch,
  onClearBatch,
  onRefreshData,
}) {
  const [singleMessage, setSingleMessage] = useState("Hello from Client");
  const [singleSending, setSingleSending] = useState(false);
  const [singleResult, setSingleResult] = useState(null);
  const [singleError, setSingleError] = useState(null);
  const [singleHistory, setSingleHistory] = useState([]);

  const [batchMessage, setBatchMessage] = useState("Batch Request");
  const [batchCount, setBatchCount] = useState(9);
  const [batchError, setBatchError] = useState(null);
  const [resultsSource, setResultsSource] = useState("batch");

  const isBatchRunning = Boolean(liveBatch?.isRunning);

  const serverByName = {};
  (servers || []).forEach((s) => {
    serverByName[s.name] = s;
  });

  const handleSingleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = singleMessage.trim();
    if (!trimmed) {
      setSingleError("Enter a request message.");
      return;
    }

    setSingleSending(true);
    setSingleError(null);

    try {
      const { data } = await simulateRequest(trimmed, 1);
      const entry = {
        seq: data.request_id || singleHistory.length + 1,
        request_id: data.request_id,
        selected_server: data.selected_server,
        status: data.status,
        response_time_ms: data.response_time_ms,
        response: data.response,
        message: trimmed,
      };
      setSingleResult(entry);
      setSingleHistory((prev) => [entry, ...prev].slice(0, 50));
      setResultsSource("single");
      await onRefreshData?.();
    } catch (err) {
      setSingleError(err.message || "Failed to send single TCP request.");
    } finally {
      setSingleSending(false);
    }
  };

  const handleBatchSubmit = async (e) => {
    e.preventDefault();
    const trimmed = batchMessage.trim();
    if (!trimmed) {
      setBatchError("Enter a request message.");
      return;
    }
    const parsedCount = Number(batchCount);
    if (!Number.isInteger(parsedCount) || parsedCount < 1 || parsedCount > 300) {
      setBatchError("Request count must be between 1 and 300.");
      return;
    }

    setBatchError(null);
    setResultsSource("batch");
    try {
      await onStartLiveDispatch(trimmed, parsedCount);
    } catch (err) {
      setBatchError(err.message || "Failed to run batch requests.");
    }
  };

  const batchRequests = liveBatch?.requests || [];
  const totalBatch = liveBatch?.totalCount ?? 0;
  const completedBatch = liveBatch?.completed ?? 0;
  const failedBatch = liveBatch?.failed ?? 0;
  const processingBatch = liveBatch?.processing ?? 0;
  const pendingBatch = liveBatch?.waiting ?? 0;

  const displayedResults =
    resultsSource === "single" && !isBatchRunning
      ? singleHistory
      : batchRequests.length > 0
      ? batchRequests
      : singleHistory;

  const processingLabel = isBatchRunning
    ? `Processing #${liveBatch?.currentIndex || 0} of ${totalBatch}`
    : liveBatch?.phase === "completed"
    ? `Completed ${totalBatch} requests`
    : "Ready";

  return (
    <div className="space-y-6">
      {/* A. SINGLE REQUEST */}
      <section
        aria-label="Single Request"
        className="rounded-xl bg-[#0b110e] border border-[#1a2a22] p-5 space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-white">A. Single Request</h2>
          <span className="text-[11px] font-mono text-zinc-500">
            TCP 127.0.0.1:9000
          </span>
        </div>

        <form
          onSubmit={handleSingleSubmit}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
        >
          <input
            id="single-message"
            type="text"
            value={singleMessage}
            onChange={(e) => setSingleMessage(e.target.value)}
            placeholder="Enter request message…"
            disabled={singleSending || isBatchRunning}
            className="flex-1 h-10 rounded-lg bg-[#050807] border border-[#1a2a22] focus:border-emerald-500 focus:outline-none px-3.5 text-sm text-white placeholder-zinc-600 disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={singleSending || isBatchRunning || apiDisconnected}
            className="h-10 px-5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 disabled:cursor-not-allowed text-black whitespace-nowrap transition-colors shrink-0"
          >
            {singleSending ? "Sending…" : "Send Single Request"}
          </button>
        </form>

        {singleError && (
          <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2">
            {singleError}
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="rounded-lg bg-[#050807] border border-[#17241d] px-3.5 py-2.5">
            <span className="block text-[10px] uppercase tracking-wider text-zinc-500">
              Assigned Server
            </span>
            <span className="block font-mono font-semibold text-emerald-400 mt-1">
              {singleResult?.selected_server || "—"}
            </span>
          </div>

          <div className="rounded-lg bg-[#050807] border border-[#17241d] px-3.5 py-2.5">
            <span className="block text-[10px] uppercase tracking-wider text-zinc-500">
              Request Status
            </span>
            <span
              className={`block font-mono font-semibold mt-1 ${
                singleResult?.status === "SUCCESS"
                  ? "text-emerald-400"
                  : singleResult?.status === "FAILED"
                  ? "text-rose-400"
                  : "text-zinc-400"
              }`}
            >
              {singleResult?.status || "—"}
            </span>
          </div>

          <div className="rounded-lg bg-[#050807] border border-[#17241d] px-3.5 py-2.5">
            <span className="block text-[10px] uppercase tracking-wider text-zinc-500">
              Response Time
            </span>
            <span className="block font-mono text-emerald-300 mt-1 tabular-nums">
              {singleResult?.response_time_ms != null
                ? `${Number(singleResult.response_time_ms).toFixed(2)} ms`
                : "—"}
            </span>
          </div>

          <div className="rounded-lg bg-[#050807] border border-[#17241d] px-3.5 py-2.5">
            <span className="block text-[10px] uppercase tracking-wider text-zinc-500">
              Response Message
            </span>
            <span className="block font-mono text-zinc-200 mt-1 truncate">
              {singleResult?.response || "—"}
            </span>
          </div>
        </div>
      </section>

      {/* B. MULTIPLE REQUESTS */}
      <section
        aria-label="Multiple Requests"
        className="rounded-xl bg-[#0b110e] border border-[#1a2a22] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-white">
            B. Multiple Requests
          </h2>
          <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border ${
                isBatchRunning
                  ? "bg-emerald-500/15 border-emerald-400/50 text-emerald-300"
                  : "bg-[#050807] border-[#17241d] text-zinc-300"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isBatchRunning ? "bg-emerald-400 dot-pulse" : "bg-zinc-500"
                }`}
              />
              {processingLabel}
            </span>
            {batchRequests.length > 0 && (
              <span className="text-zinc-400">
                Pending {pendingBatch} &middot; Proc {processingBatch} &middot;{" "}
                <span className="text-emerald-400">OK {completedBatch}</span> &middot;{" "}
                <span className="text-rose-400">Fail {failedBatch}</span>
              </span>
            )}
          </div>
        </div>

        <form
          onSubmit={handleBatchSubmit}
          className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center"
        >
          <input
            id="batch-message"
            type="text"
            value={batchMessage}
            onChange={(e) => setBatchMessage(e.target.value)}
            placeholder="Batch request message…"
            disabled={isBatchRunning}
            className="lg:col-span-4 h-10 rounded-lg bg-[#050807] border border-[#1a2a22] focus:border-emerald-500 focus:outline-none px-3.5 text-sm text-white placeholder-zinc-600 disabled:opacity-60"
          />

          <div className="lg:col-span-3 flex items-center gap-1.5">
            {BATCH_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                disabled={isBatchRunning}
                onClick={() => setBatchCount(preset)}
                className={`flex-1 h-10 rounded-lg text-xs font-mono font-semibold border transition-colors ${
                  Number(batchCount) === preset
                    ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/55"
                    : "bg-[#050807] text-zinc-400 border-[#1a2a22] hover:text-zinc-200"
                }`}
              >
                {preset}
              </button>
            ))}
          </div>

          <input
            id="batch-count"
            type="number"
            min={1}
            max={300}
            value={batchCount}
            onChange={(e) => setBatchCount(e.target.value)}
            disabled={isBatchRunning}
            aria-label="Custom request count"
            className="lg:col-span-2 h-10 rounded-lg bg-[#050807] border border-[#1a2a22] focus:border-emerald-500 focus:outline-none px-3 text-sm font-mono text-white text-center disabled:opacity-60"
          />

          <button
            type="submit"
            disabled={isBatchRunning || singleSending || apiDisconnected}
            className="lg:col-span-3 h-10 px-4 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 disabled:cursor-not-allowed text-black whitespace-nowrap transition-colors"
          >
            {isBatchRunning ? "Processing…" : "Send Multiple Requests"}
          </button>
        </form>

        {batchError && (
          <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2">
            {batchError}
          </p>
        )}

        {/* Server-wise Request Distribution */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
          {BACKEND_NAMES.map((name) => {
            const srv = serverByName[name];
            const isOffline = !apiDisconnected && srv?.status === "OFFLINE";
            const stat = liveBatch?.serverStats?.[name] || {
              received: 0,
              success: 0,
              failed: 0,
              request_numbers: [],
            };
            const pct =
              totalBatch > 0 ? Math.round((stat.received / totalBatch) * 100) : 0;
            const nums = stat.request_numbers || [];

            return (
              <div
                key={name}
                className={`rounded-lg border p-3.5 text-xs space-y-2 ${
                  isOffline
                    ? "bg-rose-500/[0.05] border-rose-500/35"
                    : "bg-[#050807] border-[#17241d]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-white">
                    {name}{" "}
                    <span className="font-mono text-zinc-500 font-normal">
                      :{srv?.port || (name === "Server 1" ? 9001 : name === "Server 2" ? 9002 : 9003)}
                    </span>
                  </span>
                  <span
                    className={`font-mono font-bold tabular-nums ${
                      isOffline ? "text-rose-400" : "text-emerald-400"
                    }`}
                  >
                    {isOffline ? "OFFLINE" : `${stat.received} (${pct}%)`}
                  </span>
                </div>

                <div className="h-1.5 w-full rounded-full bg-[#0b110e] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-200 ${
                      isOffline ? "bg-rose-500/50" : "bg-emerald-500"
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="font-mono text-[11px] text-zinc-400 truncate">
                  {nums.length === 0
                    ? isOffline
                      ? "Skipped"
                      : "No requests yet"
                    : nums
                        .slice(0, 10)
                        .map((n) => `#${n}`)
                        .join(", ") +
                      (nums.length > 10 ? ` (+${nums.length - 10})` : "")}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* C. REQUEST RESULTS TABLE */}
      <section
        aria-label="Request Results"
        className="rounded-xl bg-[#0b110e] border border-[#1a2a22] p-5 space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-white">
            C. Request Results ({displayedResults.length})
          </h2>
          {displayedResults.length > 0 && !isBatchRunning && (
            <button
              type="button"
              onClick={() => {
                onClearBatch?.();
                setSingleHistory([]);
                setSingleResult(null);
              }}
              className="text-xs text-zinc-400 hover:text-zinc-200 transition-colors"
            >
              Clear Results
            </button>
          )}
        </div>

        <div className="overflow-x-auto rounded-lg border border-[#17241d]">
          <table className="min-w-full divide-y divide-[#17241d] text-left text-xs">
            <thead className="bg-[#050807]">
              <tr>
                {[
                  "Request ID",
                  "Assigned Server",
                  "Status",
                  "Response Time",
                  "Response Message",
                ].map((col) => (
                  <th
                    key={col}
                    className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 whitespace-nowrap"
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#17241d] bg-[#070b09]">
              {displayedResults.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-zinc-500"
                  >
                    Send a single or multiple request above to view results.
                  </td>
                </tr>
              ) : (
                displayedResults.slice(0, 100).map((req, idx) => {
                  const isOk =
                    req.status === "COMPLETED" || req.status === "SUCCESS";
                  const isFail = req.status === "FAILED";
                  const isProc =
                    req.status === "PROCESSING" || req.status === "ROUTING";

                  return (
                    <tr
                      key={`${req.seq}-${req.request_id || idx}`}
                      className="hover:bg-[#0d1612] transition-colors"
                    >
                      <td className="px-4 py-2.5 font-mono text-white whitespace-nowrap tabular-nums">
                        #{req.seq}
                        {req.request_id && req.request_id !== req.seq ? (
                          <span className="text-zinc-500 ml-1.5 text-[11px]">
                            (DB #{req.request_id})
                          </span>
                        ) : null}
                      </td>
                      <td className="px-4 py-2.5 font-mono whitespace-nowrap">
                        <span
                          className={
                            req.selected_server && req.selected_server !== "None"
                              ? "text-emerald-400 font-semibold"
                              : "text-zinc-500"
                          }
                        >
                          {req.selected_server || "—"}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded font-mono text-[10px] font-semibold border ${
                            isOk
                              ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
                              : isFail
                              ? "bg-rose-500/10 text-rose-300 border-rose-500/30"
                              : isProc
                              ? "bg-emerald-500/20 text-emerald-200 border-emerald-400/50"
                              : "bg-zinc-800 text-zinc-400 border-zinc-700"
                          }`}
                        >
                          {req.status === "WAITING" ? "PENDING" : req.status}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-emerald-300 whitespace-nowrap tabular-nums">
                        {req.response_time_ms != null
                          ? `${Number(req.response_time_ms).toFixed(2)} ms`
                          : "—"}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-zinc-300 max-w-md truncate">
                        {req.response || req.message || "—"}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {displayedResults.length > 100 && (
          <p className="text-[11px] font-mono text-zinc-500">
            Showing first 100 rows; all {displayedResults.length} requests are logged in SQLite.
          </p>
        )}
      </section>
    </div>
  );
}
