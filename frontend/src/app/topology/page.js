"use client";

import NetworkArchitecture from "../../components/NetworkArchitecture";
import SpeedPauseControls from "../../components/SpeedPauseControls";
import { useSimulator } from "../../context/SimulatorContext";

export default function TopologyPage() {
  const {
    health,
    lastRoutedServer,
    liveBatch,
    apiError,
    animDurationSec,
    startLiveDispatch,
    cancelAndClearBatch,
  } = useSimulator();

  const isRunning = Boolean(liveBatch?.isRunning);

  return (
    <div className="space-y-5">
      <div className="rounded-xl bg-[#0b110e] border border-[#1a2a22] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={Boolean(apiError) || isRunning}
            onClick={() => startLiveDispatch("Topology Probe", 1)}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-black transition-colors"
          >
            Send 1 Packet
          </button>
          <button
            type="button"
            disabled={Boolean(apiError) || isRunning}
            onClick={() => startLiveDispatch("Topology Stream", 9)}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#0e1914] hover:bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 disabled:opacity-45 transition-colors"
          >
            Send 9 Packets
          </button>
        </div>

        <SpeedPauseControls onReset={() => cancelAndClearBatch(false)} />
      </div>

      <NetworkArchitecture
        health={health}
        servers={health?.servers || []}
        lastRoutedServer={lastRoutedServer}
        liveBatch={liveBatch}
        apiDisconnected={Boolean(apiError)}
        animDurationSec={animDurationSec}
      />
    </div>
  );
}
