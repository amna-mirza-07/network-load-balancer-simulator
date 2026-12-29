"use client";

import ServerStatusCards from "../../components/ServerStatusCards";
import { useSimulator } from "../../context/SimulatorContext";

export default function ServersPage() {
  const {
    health,
    stats,
    actionLoading,
    actionError,
    demoBusy,
    apiError,
    handleStartServer,
    handleStopServer,
    handleRestartAll,
  } = useSimulator();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#0b110e] border border-[#1a2a22] px-5 py-3.5">
        <p className="text-xs text-zinc-400">
          Start or stop TCP backend processes independently on ports 9001–9003.
        </p>
        <button
          type="button"
          disabled={Boolean(apiError) || demoBusy}
          onClick={handleRestartAll}
          className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-black transition-colors"
        >
          Restart All Servers
        </button>
      </div>

      <ServerStatusCards
        servers={health?.servers || []}
        distribution={stats?.distribution}
        actionLoading={actionLoading}
        actionError={actionError}
        apiDisconnected={Boolean(apiError)}
        onStartServer={handleStartServer}
        onStopServer={handleStopServer}
      />
    </div>
  );
}
