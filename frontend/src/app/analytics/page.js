"use client";

import AnalyticsSection from "../../components/AnalyticsSection";
import { useSimulator } from "../../context/SimulatorContext";

export default function AnalyticsPage() {
  const { analytics, stats, apiError, isInitialLoading } = useSimulator();

  return (
    <AnalyticsSection
      analytics={analytics}
      stats={stats}
      apiDisconnected={Boolean(apiError)}
      isLoading={isInitialLoading}
    />
  );
}
