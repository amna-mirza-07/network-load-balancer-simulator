"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useSimulator } from "../context/SimulatorContext";
import { getCaseStudyBySlug } from "../lib/scenarios";
import SpeedPauseControls from "./SpeedPauseControls";
import NetworkArchitecture from "./NetworkArchitecture";
import {
  DistributionSummary,
  LiveRoutingTrack,
  NumberedRequestGrid,
} from "./ClientSimulator";

export default function CaseStudyWorkspace({ slug }) {
  const scenario = getCaseStudyBySlug(slug);
  const {
    health,
    config,
    liveBatch,
    lastRoutedServer,
    demoBusy,
    demoBanner,
    apiError,
    animDurationSec,
    isPaused,
    runCaseStudy,
    cancelAndClearBatch,
    handleSaveConfig,
  } = useSimulator();

  const [targetServerId, setTargetServerId] = useState(2);
  const [reqCount, setReqCount] = useState(
    slug === "server-overloading"
      ? 50
      : slug === "complete-failure"
      ? 1
      : slug === "server-recovery"
      ? 6
      : 9
  );
  const [maxQueueInput, setMaxQueueInput] = useState(config?.max_queue_limit ?? 50);
  const [excessPolicy, setExcessPolicy] = useState(
    config?.excess_policy ?? "REJECT_EXCESS"
  );
  const [simulateOutageFirst, setSimulateOutageFirst] = useState(true);
  const [hasStartedHere, setHasStartedHere] = useState(false);

  const demoStageRef = useRef(null);

  useEffect(() => {
    if (config) {
      setMaxQueueInput(config.max_queue_limit ?? 50);
      setExcessPolicy(config.excess_policy ?? "REJECT_EXCESS");
    }
  }, [config]);

  // Keep each scenario workspace clean on open if a previous completed run sits in memory
  useEffect(() => {
    setHasStartedHere(false);
    if (!demoBusy && !liveBatch?.isRunning) {
      cancelAndClearBatch(false);
    }
    // Intentionally run when scenario slug changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  const servers = health?.servers || [];
  const offlineServers = !apiError
    ? servers.filter((s) => s.status === "OFFLINE")
    : [];
  const isRunning = demoBusy || Boolean(liveBatch?.isRunning);
  const scopedBatch = hasStartedHere ? liveBatch : null;

  const handleStart = async () => {
    setHasStartedHere(true);
    setTimeout(() => {
      demoStageRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 80);

    if (slug === "server-overloading") {
      try {
        await handleSaveConfig({
          ...(config || {}),
          max_queue_limit: Number(maxQueueInput) || 50,
          excess_policy: excessPolicy,
        });
      } catch {
        // Proceed with active backend config
      }
    }

    await runCaseStudy(slug, {
      targetServerId,
      requestCount: reqCount,
      simulateOutageFirst,
    });
  };

  const handleReset = async () => {
    setHasStartedHere(false);
    await cancelAndClearBatch(true);
  };

  const showOverloadMetrics = slug === "server-overloading";
  const overloadMaxQ = scopedBatch?.max_queue_limit ?? maxQueueInput;
  const overloadQueue = scopedBatch?.queue_length ?? 0;
  const overloadPct =
    overloadMaxQ > 0
      ? Math.min(100, Math.round((overloadQueue / overloadMaxQ) * 100))
      : 0;
  const overloadStatus =
    !apiError && servers.every((s) => s.status === "OFFLINE")
      ? "Unavailable"
      : scopedBatch?.workload_status || "Healthy";

  return (
    <div className="space-y-6">
      {/* Minimal Header & Controls */}
      <div className="rounded-xl bg-[#0b110e] border border-[#1a2a22] p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Link
                href="/case-studies"
                className="text-xs font-mono text-emerald-400 hover:text-emerald-300"
              >
                Case Studies
              </Link>
              <span className="text-zinc-600 text-xs">/</span>
              <span className="text-xs font-mono text-zinc-400">
                Scenario {scenario.id}
              </span>
            </div>
            <h2 className="text-base font-semibold text-white">
              {scenario.title}
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">{scenario.summary}</p>
          </div>

          <SpeedPauseControls onReset={handleReset} />
        </div>

        {/* Scenario-Specific Controls ONLY */}
        <div className="pt-3 border-t border-[#17241d] flex flex-wrap items-center gap-3">
          {slug === "single-failure" && (
            <>
              <label className="inline-flex items-center gap-2 text-xs text-zinc-300">
                <span>Fail Server:</span>
                <select
                  value={targetServerId}
                  onChange={(e) => setTargetServerId(Number(e.target.value))}
                  disabled={isRunning}
                  className="rounded-lg bg-[#050807] border border-[#1a2a22] px-2.5 py-1.5 font-mono text-xs text-white focus:border-emerald-500 focus:outline-none"
                >
                  <option value={1}>Server 1 (:9001)</option>
                  <option value={2}>Server 2 (:9002)</option>
                  <option value={3}>Server 3 (:9003)</option>
                </select>
              </label>

              <label className="inline-flex items-center gap-2 text-xs text-zinc-300">
                <span>Requests:</span>
                <select
                  value={reqCount}
                  onChange={(e) => setReqCount(Number(e.target.value))}
                  disabled={isRunning}
                  className="rounded-lg bg-[#050807] border border-[#1a2a22] px-2.5 py-1.5 font-mono text-xs text-white focus:border-emerald-500 focus:outline-none"
                >
                  <option value={6}>6</option>
                  <option value={9}>9</option>
                  <option value={12}>12</option>
                </select>
              </label>
            </>
          )}

          {slug === "server-overloading" && (
            <>
              <div className="inline-flex items-center gap-1.5">
                {[50, 100].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={isRunning}
                    onClick={() => setReqCount(preset)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-mono border transition-colors ${
                      Number(reqCount) === preset
                        ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/50"
                        : "bg-[#050807] text-zinc-400 border-[#1a2a22] hover:text-zinc-200"
                    }`}
                  >
                    {preset} reqs
                  </button>
                ))}
                <input
                  type="number"
                  min={10}
                  max={300}
                  value={reqCount}
                  onChange={(e) => setReqCount(e.target.value)}
                  disabled={isRunning}
                  aria-label="Custom overload request count"
                  className="w-20 rounded-lg bg-[#050807] border border-[#1a2a22] px-2.5 py-1.5 text-xs font-mono text-white text-center focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-zinc-300">
                <span>Queue Limit:</span>
                <input
                  type="number"
                  min={5}
                  max={300}
                  value={maxQueueInput}
                  onChange={(e) => setMaxQueueInput(e.target.value)}
                  disabled={isRunning}
                  className="w-16 rounded-lg bg-[#050807] border border-[#1a2a22] px-2 py-1.5 text-xs font-mono text-white text-center focus:border-emerald-500 focus:outline-none"
                />
              </label>

              <select
                value={excessPolicy}
                onChange={(e) => setExcessPolicy(e.target.value)}
                disabled={isRunning}
                aria-label="Excess Request Policy"
                className="rounded-lg bg-[#050807] border border-[#1a2a22] px-2.5 py-1.5 text-xs text-zinc-200 focus:border-emerald-500 focus:outline-none"
              >
                <option value="REJECT_EXCESS">Reject Excess (503)</option>
                <option value="THROTTLE_WAIT">Queue &amp; Wait</option>
              </select>
            </>
          )}

          {slug === "complete-failure" && (
            <label className="inline-flex items-center gap-2 text-xs text-zinc-300">
              <span>Test Requests:</span>
              <select
                value={reqCount}
                onChange={(e) => setReqCount(Number(e.target.value))}
                disabled={isRunning}
                className="rounded-lg bg-[#050807] border border-[#1a2a22] px-2.5 py-1.5 font-mono text-xs text-white focus:border-emerald-500 focus:outline-none"
              >
                <option value={1}>1 Request</option>
                <option value={3}>3 Requests</option>
              </select>
            </label>
          )}

          {slug === "server-recovery" && (
            <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={simulateOutageFirst}
                onChange={(e) => setSimulateOutageFirst(e.target.checked)}
                disabled={isRunning}
                className="rounded border-[#1a2a22] bg-[#050807] text-emerald-500 focus:ring-0"
              />
              <span>Simulate outage first before recovery</span>
            </label>
          )}

          <button
            type="button"
            disabled={Boolean(apiError) || isRunning}
            onClick={handleStart}
            className="ml-auto px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 disabled:cursor-not-allowed text-black shadow-[0_0_14px_rgba(16,185,129,0.22)] transition-colors"
          >
            {isRunning
              ? isPaused
                ? "Paused"
                : "Running Demo…"
              : "Start Demo"}
          </button>
        </div>

        {/* Concise 1-2 line status notification */}
        {(demoBanner || isPaused) && hasStartedHere && (
          <div
            className={`rounded-lg border px-3.5 py-2 text-xs font-medium ${
              isPaused
                ? "bg-amber-500/10 border-amber-500/35 text-amber-200"
                : demoBanner?.tone === "error"
                ? "bg-rose-500/10 border-rose-500/35 text-rose-300"
                : demoBanner?.tone === "warn"
                ? "bg-amber-500/10 border-amber-500/35 text-amber-200"
                : "bg-emerald-500/10 border-emerald-500/35 text-emerald-300"
            }`}
          >
            {isPaused
              ? "Demonstration paused. Click Resume to continue step-by-step playback."
              : demoBanner?.text}
          </div>
        )}
      </div>

      {/* Live Server Health Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {(servers.length > 0
          ? servers
          : [
              { id: 1, name: "Server 1", port: 9001, status: "UNKNOWN" },
              { id: 2, name: "Server 2", port: 9002, status: "UNKNOWN" },
              { id: 3, name: "Server 3", port: 9003, status: "UNKNOWN" },
            ]
        ).map((srv) => {
          const isOnline = !apiError && srv.status === "ONLINE";
          const isOffline = !apiError && srv.status === "OFFLINE";
          const workload = scopedBatch?.serverStats?.[srv.name]?.workload_status || srv.workload_status;
          return (
            <div
              key={srv.id}
              className={`rounded-lg border px-4 py-3 flex items-center justify-between gap-2 text-xs ${
                isOffline
                  ? "bg-rose-500/[0.06] border-rose-500/35"
                  : isOnline && (workload === "High Load" || workload === "Overloaded")
                  ? "bg-amber-500/[0.06] border-amber-500/40"
                  : isOnline
                  ? "bg-[#0b110e] border-emerald-500/30"
                  : "bg-[#0b110e] border-[#1a2a22]"
              }`}
            >
              <div className="min-w-0">
                <p className="font-semibold text-white">
                  {srv.name} <span className="font-mono text-zinc-400">:{srv.port}</span>
                </p>
                <p className="text-[11px] font-mono text-zinc-400 truncate mt-0.5">
                  {isOffline
                    ? srv.failure_reason || "Connection refused."
                    : srv.probe_latency_ms != null
                    ? `Health OK · ${Number(srv.probe_latency_ms).toFixed(2)} ms`
                    : "Health OK"}
                </p>
              </div>
              <span
                className={`px-2 py-0.5 rounded font-mono text-[10px] font-semibold border shrink-0 ${
                  isOffline
                    ? "bg-rose-500/10 text-rose-300 border-rose-500/30"
                    : isOnline && (workload === "High Load" || workload === "Overloaded")
                    ? "bg-amber-500/10 text-amber-300 border-amber-500/35"
                    : isOnline
                    ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
                    : "bg-zinc-800 text-zinc-300 border-zinc-700"
                }`}
              >
                {isOffline
                  ? "OFFLINE"
                  : isOnline && (workload === "High Load" || workload === "Overloaded")
                  ? workload.toUpperCase()
                  : srv.status}
              </span>
            </div>
          );
        })}
      </div>

      {/* Auto-scroll target: Active Demonstration Stage */}
      <div ref={demoStageRef} className="space-y-5 scroll-mt-24">
        {/* Failure explanation cards (for Scenarios 2 & 4 or whenever an actual failure exists) */}
        {(slug === "single-failure" || slug === "complete-failure") &&
          offlineServers.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {offlineServers.map((srv) => (
                <div
                  key={srv.id}
                  className="rounded-lg bg-rose-500/[0.08] border border-rose-500/35 px-4 py-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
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
                    {offlineServers.length < 3
                      ? "Requests redirected to available servers."
                      : "No healthy backend servers available."}
                  </p>
                </div>
              ))}
            </div>
          )}

        {/* Overload Queue Telemetry (Scenario 3 only) */}
        {showOverloadMetrics && (
          <div className="rounded-xl bg-[#0b110e] border border-[#1a2a22] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-white">
                Server Queue &amp; Overload Metrics
              </h3>
              <span
                className={`px-2.5 py-1 rounded text-xs font-semibold border ${
                  overloadStatus === "Overloaded" || overloadStatus === "Unavailable"
                    ? "bg-rose-500/10 text-rose-300 border-rose-500/35"
                    : overloadStatus === "High Load"
                    ? "bg-amber-500/10 text-amber-300 border-amber-500/35"
                    : "bg-emerald-500/10 text-emerald-300 border-emerald-500/35"
                }`}
              >
                Status: {overloadStatus}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 text-xs">
              {[
                { label: "Incoming", val: scopedBatch?.totalCount ?? 0, cls: "text-white" },
                { label: "Processing", val: scopedBatch?.processing ?? 0, cls: "text-emerald-400" },
                { label: "Waiting", val: scopedBatch?.waiting ?? 0, cls: "text-amber-300" },
                { label: "Completed", val: scopedBatch?.completed ?? 0, cls: "text-emerald-400" },
                { label: "Failed / Dropped", val: scopedBatch?.failed ?? 0, cls: "text-rose-400" },
                { label: "Queue Length", val: `${overloadQueue} / ${overloadMaxQ}`, cls: "text-amber-300" },
                {
                  label: "Avg Response",
                  val:
                    scopedBatch?.avg_response_time_ms != null
                      ? `${scopedBatch.avg_response_time_ms} ms`
                      : "—",
                  cls: "text-emerald-300",
                },
              ].map((m) => (
                <div
                  key={m.label}
                  className="rounded-lg bg-[#050807] border border-[#17241d] p-3"
                >
                  <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                    {m.label}
                  </p>
                  <p className={`text-base font-bold font-mono mt-1 tabular-nums ${m.cls}`}>
                    {m.val}
                  </p>
                </div>
              ))}
            </div>

            <div className="h-2 w-full rounded-full bg-[#050807] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-200 ${
                  overloadPct >= 80
                    ? "bg-rose-500"
                    : overloadPct >= 40
                    ? "bg-amber-400"
                    : "bg-emerald-500"
                }`}
                style={{ width: `${overloadPct}%` }}
              />
            </div>

            {(scopedBatch?.warnings || []).length > 0 && (
              <div className="space-y-1.5">
                {scopedBatch.warnings.map((w, idx) => (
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
        )}

        {/* Dedicated Topology Visualization */}
        <NetworkArchitecture
          health={health}
          servers={servers}
          lastRoutedServer={hasStartedHere ? lastRoutedServer : null}
          liveBatch={scopedBatch}
          apiDisconnected={Boolean(apiError)}
          animDurationSec={animDurationSec}
          compactHeader
        />

        {/* Real-time Numbered Distribution & Summary */}
        <div className="rounded-xl bg-[#0b110e] border border-[#1a2a22] p-5 space-y-4">
          <LiveRoutingTrack
            servers={servers}
            liveBatch={scopedBatch}
            apiDisconnected={Boolean(apiError)}
            animDurationSec={animDurationSec}
          />
          <DistributionSummary liveBatch={scopedBatch} />
          <NumberedRequestGrid requests={scopedBatch?.requests} />
        </div>
      </div>
    </div>
  );
}
