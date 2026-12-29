"use client";

import OverviewSection from "../components/OverviewSection";
import { useSimulator } from "../context/SimulatorContext";

export default function OverviewPage() {
  const { stats, health, apiError, isInitialLoading } = useSimulator();

  return (
    <OverviewSection
      stats={stats}
      health={health}
      apiDisconnected={Boolean(apiError)}
      isLoading={isInitialLoading}
    />
  );
}
