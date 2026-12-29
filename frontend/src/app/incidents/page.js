"use client";

import IncidentHistorySection from "../../components/IncidentHistorySection";
import { useSimulator } from "../../context/SimulatorContext";

export default function IncidentsPage() {
  const { health, incidents, apiError } = useSimulator();

  return (
    <IncidentHistorySection
      servers={health?.servers || []}
      incidents={incidents}
      apiDisconnected={Boolean(apiError)}
    />
  );
}
