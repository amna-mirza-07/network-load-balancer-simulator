"use client";

import { useRef, useState } from "react";
import { useSimulator } from "../../context/SimulatorContext";
import SpeedPauseControls from "../../components/SpeedPauseControls";
import NetworkArchitecture from "../../components/NetworkArchitecture";
import {
  DistributionSummary,
  LiveRoutingTrack,
  NumberedRequestGrid,
} from "../../components/ClientSimulator";
import OverloadMonitor from "../../components/OverloadMonitor";

export default function DemonstrationPage() {
  const {
    health,
    config,
    liveBatch,
    lastRoutedServer,
    demoBusy,
    demoBanner,
    isPaused,
    apiError,
    animDurationSec,
    startLiveDispatch,
    handleStopServer,
    handleRestartAll,
    cancelAndClearBatch,
    handleSaveConfig,
    setDemoBanner,
  } = useSimulator();

  const [customCount, setCustomCount] = useState(25);
  const stageRef = useRef(null);
  const servers = health?.servers || [];
  const isRunning = demoBusy || Boolean(liveBatch?.isRunning);

  const triggerDispatch = async (count) => {
    setTimeout(() => {
      stageRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
    setDemoBanner({
      tone: count >= 50 ? "warn" : "ok",
      text: `Dispatching ${count} numbered TCP request(s) through Load Balancer (:9000).`,
    });
    await startLiveDispatch("Demo Request", Number(count));
  };

  return (
    <div className="space-y-6">
      {/* Presentation Controls */}
      <div className="rounded-xl bg-[#0b110e] border border-[#1a2a22] p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-white">
              Live Presentation Demonstration
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Slow animation speed is active by default with Pause and Resume controls
            </p>
          </div>
          <SpeedPauseControls onReset={() => cancelAndClearBatch(false)} />
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#17241d]">
          <button
            type="button"
            disabled={Boolean(apiError) || isRunning}
            onClick={() => triggerDispatch(9)}
            className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 disabled:cursor-not-allowed text-black transition-colors"
          >
            Start Demo (9 Requests)
          </button>

          <button
            type="button"
            disabled={Boolean(apiError) || isRunning}
            onClick={() => triggerDispatch(50)}
            className="px-3 py-2 rounded-lg text-xs font-semibold bg-[#0e1914] hover:bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
          >
            Send 50 Requests
          </button>

          <button
            type="button"
            disabled={Boolean(apiError) || isRunning}
            onClick={() => triggerDispatch(100)}
            className="px-3 py-2 rounded-lg text-xs font-semibold bg-[#0e1914] hover:bg-amber-500/15 text-amber-300 border border-amber-500/30 disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
          >
            Send 100 Requests
          </button>

          <div className="inline-flex items-center gap-1.5 bg-[#050807] border border-[#1a2a22] rounded-lg px-2 py-1">
            <input
              type="number"
              min={1}
              max={300}
              value={customCount}
              onChange={(e) => setCustomCount(e.target.value)}
              disabled={isRunning}
              aria-label="Custom request count"
              className="w-14 bg-transparent text-xs font-mono text-white text-center focus:outline-none"
            />
            <button
              type="button"
              disabled={Boolean(apiError) || isRunning}
              onClick={() => triggerDispatch(customCount)}
              className="px-2.5 py-1 rounded bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 text-xs font-semibold disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
            >
              Send Custom
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#17241d]">
          {[1, 2, 3].map((id) => (
            <button
              key={id}
              type="button"
              disabled={Boolean(apiError) || isRunning}
              onClick={() => handleStopServer(id)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
            >
              Stop Server {id}
            </button>
          ))}
          <button
            type="button"
            disabled={Boolean(apiError) || isRunning}
            onClick={handleRestartAll}
            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/35 disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
          >
            Restart All Servers
          </button>
        </div>

        {(demoBanner || isPaused) && (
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
              ? "Demonstration paused. Click Resume to continue."
              : demoBanner?.text}
          </div>
        )}
      </div>

      {/* Auto-scrolled Active Demonstration Stage */}
      <div ref={stageRef} className="space-y-5 scroll-mt-24">
        <NetworkArchitecture
          health={health}
          servers={servers}
          lastRoutedServer={lastRoutedServer}
          liveBatch={liveBatch}
          apiDisconnected={Boolean(apiError)}
          animDurationSec={animDurationSec}
          compactHeader
        />

        <div className="rounded-xl bg-[#0b110e] border border-[#1a2a22] p-5 space-y-4">
          <LiveRoutingTrack
            servers={servers}
            liveBatch={liveBatch}
            apiDisconnected={Boolean(apiError)}
            animDurationSec={animDurationSec}
          />
          <DistributionSummary liveBatch={liveBatch} />
          <NumberedRequestGrid requests={liveBatch?.requests} />
        </div>

        {liveBatch && liveBatch.totalCount > 25 && (
          <OverloadMonitor
            config={config}
            liveBatch={liveBatch}
            servers={servers}
            apiDisconnected={Boolean(apiError)}
            onSaveConfig={handleSaveConfig}
          />
        )}
      </div>
    </div>
  );
}
