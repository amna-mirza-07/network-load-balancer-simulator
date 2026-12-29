"use client";

import ClientSimulator from "../../components/ClientSimulator";
import SpeedPauseControls from "../../components/SpeedPauseControls";
import { useSimulator } from "../../context/SimulatorContext";

export default function SimulatorPage() {
  const {
    health,
    liveBatch,
    apiError,
    startLiveDispatch,
    cancelAndClearBatch,
    loadDashboardData,
  } = useSimulator();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-end">
        <SpeedPauseControls onReset={() => cancelAndClearBatch(false)} />
      </div>

      <ClientSimulator
        servers={health?.servers || []}
        apiDisconnected={Boolean(apiError)}
        liveBatch={liveBatch}
        onStartLiveDispatch={startLiveDispatch}
        onClearBatch={() => cancelAndClearBatch(false)}
        onRefreshData={() => loadDashboardData(false)}
      />
    </div>
  );
}
