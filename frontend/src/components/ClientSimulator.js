"use client";

import { useState } from "react";
import { simulateRequest } from "../lib/api";

const COUNT_PRESETS = [1, 3, 5, 10];

function RoundRobinNote() {
  return (
    <div className="rounded-lg bg-[#091224] border border-[#1a2944] p-3.5 text-xs text-slate-400 leading-relaxed">
      <p className="font-semibold text-slate-200 mb-1">
        How Round Robin works here
      </p>
      <p>
        Each request travels over TCP to{" "}
        <span className="font-mono text-slate-200">127.0.0.1:9000</span> and is
        forwarded sequentially across{" "}
        <span className="text-emerald-400 font-medium">ONLINE</span> backends
        (Server 1 &rarr; 2 &rarr; 3), skipping any{" "}
        <span className="text-rose-400 font-medium">OFFLINE</span> node. Send 3+
        requests to observe the rotation.
      </p>
    </div>
  );
}

function SingleResult({ payload }) {
  const isSuccess = payload.status === "SUCCESS";
  return (
    <div className="space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#1a2944]">
        <span className="font-semibold text-white text-sm">
          Result{payload.request_id ? ` · Request #${payload.request_id}` : ""}
        </span>
        <span
          className={`px-2.5 py-0.5 rounded-md font-semibold border ${
            isSuccess
              ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
              : "bg-rose-500/10 text-rose-300 border-rose-500/30"
          }`}
        >
          {payload.status}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-lg bg-[#070d19] border border-[#1a2944] p-3">
          <p className="text-[10px] uppercase tracking-wider text-slate-400 mb-1">
            Handled By
          </p>
          <p className="font-mono font-bold text-sky-400">
            {payload.selected_server || "—"}
          </p>
        </div>
        <div className="rounded-lg bg-[#070d19] border border-[#1a2944] p-3">
          <p className="text-[10px] uppercase tracking-wider text-slate-400 mb-1">
            Timestamp
          </p>
          <p className="font-mono text-slate-200 tabular-nums">
            {payload.timestamp || "—"}
          </p>
        </div>
      </div>

      <div className="rounded-lg bg-[#070d19] border border-[#1a2944] p-3">
        <p className="text-[10px] uppercase tracking-wider text-slate-400 mb-1">
          Server Response
        </p>
        <p className="font-mono text-slate-100 break-words">
          {payload.response}
        </p>
      </div>
    </div>
  );
}

function BatchResult({ payload }) {
  const results = payload.results || [];
  return (
    <div className="space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#1a2944]">
        <span className="font-semibold text-white text-sm">
          Batch &middot; {payload.count} Requests
        </span>
        <span className="font-mono tabular-nums">
          <span className="text-emerald-400 font-bold">
            {payload.successful} OK
          </span>
          <span className="text-slate-600 mx-1.5">/</span>
          <span className="text-rose-400 font-bold">
            {payload.failed} FAILED
          </span>
        </span>
      </div>

      {/* Round Robin Sequence Strip */}
      <div className="rounded-lg bg-[#070d19] border border-[#1a2944] px-3.5 py-3">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 mb-2">
          Round Robin Sequence
        </p>
        <div className="flex flex-wrap items-center gap-1.5 font-mono">
          {results.map((item, idx) => (
            <span
              key={`seq-${item.request_id ?? idx}`}
              className="inline-flex items-center gap-1.5"
            >
              <span
                className={`px-2 py-0.5 rounded border text-[11px] ${
                  item.status === "SUCCESS"
                    ? "bg-sky-500/10 text-sky-300 border-sky-500/30"
                    : "bg-rose-500/10 text-rose-300 border-rose-500/30"
                }`}
              >
                {item.selected_server || "None"}
              </span>
              {idx < results.length - 1 && (
                <span className="text-slate-600 text-[10px]">&rarr;</span>
              )}
            </span>
          ))}
        </div>
      </div>

      {/* Per-request rows */}
      <div className="space-y-1.5 max-h-44 overflow-y-auto pr-0.5">
        {results.map((item, idx) => (
          <div
            key={item.request_id ?? idx}
            className="flex items-center justify-between gap-2 rounded-lg bg-[#070d19] border border-[#1a2944] px-3 py-2 font-mono text-xs"
          >
            <span className="text-slate-500 shrink-0 tabular-nums">
              {item.request_id ? `#${item.request_id}` : `#${idx + 1}`}
            </span>
            <span className="text-sky-400 font-semibold shrink-0">
              {item.selected_server}
            </span>
            <span className="text-slate-300 truncate flex-1 mx-1">
              {item.response}
            </span>
            <span
              className={`shrink-0 font-bold ${
                item.status === "SUCCESS" ? "text-emerald-400" : "text-rose-400"
              }`}
            >
              {item.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ClientSimulator({ apiDisconnected, onRequestSent }) {
  const [message, setMessage] = useState("Hello from Client");
  const [count, setCount] = useState(1);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState(null);
  const [lastResult, setLastResult] = useState(null);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmed = message.trim();
    if (!trimmed) {
      setError("Please enter a request message.");
      return;
    }

    const parsedCount = Number(count);
    if (!Number.isInteger(parsedCount) || parsedCount < 1 || parsedCount > 20) {
      setError("Request count must be a whole number between 1 and 20.");
      return;
    }

    setIsSending(true);
    setError(null);

    try {
      const { data } = await simulateRequest(trimmed, parsedCount);
      setLastResult(
        parsedCount === 1
          ? { type: "single", payload: data }
          : { type: "batch", payload: data }
      );
      if (onRequestSent) await onRequestSent(data);
    } catch (err) {
      setError(err.message || "Failed to send request.");
      setLastResult(null);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <section id="simulator" aria-label="Client Request Simulator">
      <div className="mb-5">
        <div className="flex items-center gap-2.5 mb-1">
          <span className="h-4 w-1 rounded-full bg-sky-500 shrink-0" />
          <h2 className="text-base font-semibold tracking-tight text-white">
            Client Request Simulator
          </h2>
        </div>
        <p className="text-xs text-slate-400 pl-3.5">
          Send real TCP requests through Load Balancer port 9000 — observe Round Robin routing and failover
        </p>
      </div>

      <div className="rounded-xl bg-[#0c162b] border border-[#1b2b48] p-5 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Form + Note */}
        <div className="lg:col-span-5 space-y-4">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="client-message"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Request Message
              </label>
              <input
                id="client-message"
                type="text"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Enter TCP message…"
                disabled={isSending}
                className="w-full rounded-lg bg-[#070d19] border border-[#1b2b48] focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 focus:outline-none px-3.5 py-2.5 text-sm text-white placeholder-slate-600 transition-colors disabled:opacity-60"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="request-count"
                  className="text-xs font-medium text-slate-300"
                >
                  Request Count (1–20)
                </label>
                <div className="flex items-center gap-1">
                  {COUNT_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      disabled={isSending}
                      onClick={() => setCount(preset)}
                      className={`px-2 py-0.5 rounded text-[11px] font-mono border transition-colors ${
                        Number(count) === preset
                          ? "bg-blue-600/20 text-sky-300 border-blue-500/40"
                          : "bg-[#070d19] text-slate-400 border-[#1b2b48] hover:text-slate-200"
                      }`}
                    >
                      {preset}&times;
                    </button>
                  ))}
                </div>
              </div>
              <input
                id="request-count"
                type="number"
                min={1}
                max={20}
                value={count}
                onChange={(e) => setCount(e.target.value)}
                disabled={isSending}
                className="w-full rounded-lg bg-[#070d19] border border-[#1b2b48] focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 focus:outline-none px-3.5 py-2.5 text-sm font-mono text-white transition-colors disabled:opacity-60"
              />
            </div>

            <button
              type="submit"
              disabled={isSending || apiDisconnected}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-blue-600 hover:bg-blue-500 disabled:bg-[#091224] disabled:text-slate-500 disabled:border disabled:border-[#1b2b48] disabled:cursor-not-allowed text-white transition-colors"
            >
              {isSending ? (
                <>
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  Sending…
                </>
              ) : (
                <>
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
                    />
                  </svg>
                  {`Send ${Number(count) > 1 ? `${count} Requests` : "Request"}`}
                </>
              )}
            </button>
          </form>

          <RoundRobinNote />
        </div>

        {/* Results Panel */}
        <div className="lg:col-span-7 rounded-xl bg-[#091224] border border-[#1a2944] p-4 flex flex-col min-h-[260px]">
          {error ? (
            <div className="rounded-lg bg-rose-500/10 border border-rose-500/30 p-3.5 text-xs text-rose-300">
              <p className="font-semibold mb-1">Request Error</p>
              <p>{error}</p>
            </div>
          ) : !lastResult ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8 px-4">
              <svg
                className="w-9 h-9 text-slate-600 mb-3"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M13 10V3L4 14h7v7l9-11h-7z"
                />
              </svg>
              <p className="text-sm font-medium text-slate-300">
                No requests sent yet
              </p>
              <p className="text-xs text-slate-500 mt-1 max-w-xs">
                Send 3&times; or 5&times; requests to watch Round Robin distribute load across the backend pool.
              </p>
            </div>
          ) : lastResult.type === "single" ? (
            <SingleResult payload={lastResult.payload} />
          ) : (
            <BatchResult payload={lastResult.payload} />
          )}
        </div>
      </div>
    </section>
  );
}
