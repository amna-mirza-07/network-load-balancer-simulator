"use client";

import { useState } from "react";
import { simulateRequest } from "../lib/api";

const COUNT_PRESETS = [1, 3, 5, 10];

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
      if (onRequestSent) {
        await onRequestSent();
      }
    } catch (err) {
      setError(err.message || "Failed to send request.");
      setLastResult(null);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <section id="simulator" aria-label="Request Simulator">
      <div className="mb-4">
        <h2 className="text-base font-semibold text-white">
          Request Simulator
        </h2>
        <p className="text-xs text-slate-400 mt-0.5">
          Dispatch real TCP requests through Load Balancer port 9000 via POST /api/simulate
        </p>
      </div>

      <div className="rounded-xl bg-[#0f182d] border border-[#1d2d4e] p-5 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Input Form */}
        <form onSubmit={handleSubmit} className="lg:col-span-5 space-y-4">
          <div>
            <label
              htmlFor="client-message"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Request Payload Message
            </label>
            <input
              id="client-message"
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Enter TCP message..."
              disabled={isSending}
              className="w-full rounded-lg bg-[#091121] border border-[#1d2d4e] focus:border-sky-400 focus:outline-none px-3.5 py-2.5 text-sm text-white placeholder-slate-500"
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
                        : "bg-[#091121] text-slate-400 border-[#1d2d4e] hover:text-slate-200"
                    }`}
                  >
                    {preset}x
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
              className="w-full rounded-lg bg-[#091121] border border-[#1d2d4e] focus:border-sky-400 focus:outline-none px-3.5 py-2.5 text-sm font-mono text-white"
            />
          </div>

          <button
            type="submit"
            disabled={isSending || apiDisconnected}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-blue-600 hover:bg-blue-500 disabled:bg-[#131e38] disabled:text-slate-500 disabled:border disabled:border-[#1d2d4e] disabled:cursor-not-allowed text-white transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
              />
            </svg>
            {isSending
              ? "Sending TCP Requests..."
              : Number(count) > 1
              ? `Send ${count} Requests`
              : "Send Request"}
          </button>
        </form>

        {/* Response Panel */}
        <div className="lg:col-span-7 rounded-xl bg-[#091121] border border-[#1a2742] p-4 flex flex-col justify-between min-h-[210px]">
          {error ? (
            <div className="rounded-lg bg-rose-500/10 border border-rose-500/30 p-3.5 text-xs text-rose-300">
              <p className="font-semibold mb-1">Simulation Error</p>
              <p>{error}</p>
            </div>
          ) : !lastResult ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-6 px-4">
              <p className="text-sm font-medium text-slate-300">
                No request sent in this session yet
              </p>
              <p className="text-xs text-slate-500 mt-1 max-w-sm">
                Send 1 or more requests to observe Round Robin distribution and automatic failover in real time.
              </p>
            </div>
          ) : lastResult.type === "single" ? (
            <div className="space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#1a2742]">
                <span className="font-semibold text-white">
                  Response
                  {lastResult.payload.request_id
                    ? ` · Request #${lastResult.payload.request_id}`
                    : ""}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold border ${
                    lastResult.payload.status === "SUCCESS"
                      ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
                      : "bg-rose-500/10 text-rose-300 border-rose-500/30"
                  }`}
                >
                  {lastResult.payload.status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-[#0f182d] border border-[#1a2742] p-3">
                  <p className="text-[11px] text-slate-400">Responding Server</p>
                  <p className="font-mono font-semibold text-sky-400 mt-1">
                    {lastResult.payload.selected_server}
                  </p>
                </div>
                <div className="rounded-lg bg-[#0f182d] border border-[#1a2742] p-3">
                  <p className="text-[11px] text-slate-400">Timestamp</p>
                  <p className="font-mono text-slate-200 mt-1">
                    {lastResult.payload.timestamp || "—"}
                  </p>
                </div>
              </div>

              <div className="rounded-lg bg-[#0f182d] border border-[#1a2742] p-3">
                <p className="text-[11px] text-slate-400 mb-1">Payload Reply</p>
                <p className="font-mono text-slate-100 break-words">
                  {lastResult.payload.response}
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between pb-2.5 border-b border-[#1a2742]">
                <span className="font-semibold text-white">
                  Batch Result ({lastResult.payload.count} requests)
                </span>
                <span className="font-mono">
                  <span className="text-emerald-400 font-semibold">
                    {lastResult.payload.successful} OK
                  </span>
                  <span className="text-slate-600 mx-1.5">/</span>
                  <span className="text-rose-400 font-semibold">
                    {lastResult.payload.failed} FAILED
                  </span>
                </span>
              </div>

              <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                {(lastResult.payload.results || []).map((item, idx) => (
                  <div
                    key={item.request_id || idx}
                    className="flex items-center justify-between gap-2 rounded-lg bg-[#0f182d] border border-[#1a2742] px-3 py-2 font-mono"
                  >
                    <span className="text-slate-500 shrink-0">
                      {item.request_id ? `#${item.request_id}` : `#${idx + 1}`}
                    </span>
                    <span className="text-sky-400 font-semibold shrink-0">
                      {item.selected_server}
                    </span>
                    <span className="text-slate-300 truncate flex-1">
                      {item.response}
                    </span>
                    <span
                      className={`shrink-0 font-semibold ${
                        item.status === "SUCCESS"
                          ? "text-emerald-400"
                          : "text-rose-400"
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
