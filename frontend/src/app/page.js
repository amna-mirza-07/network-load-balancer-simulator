"use client";

import { useCallback, useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import Header from "../components/Header";
import OverviewSection from "../components/OverviewSection";
import ServerStatusCards from "../components/ServerStatusCards";
import NetworkArchitecture from "../components/NetworkArchitecture";
import ClientSimulator from "../components/ClientSimulator";
import RequestLogsTable from "../components/RequestLogsTable";
import {
  API_BASE_URL,
  fetchHealth,
  fetchLogs,
  fetchStats,
  startBackendServer,
  stopBackendServer,
} from "../lib/api";

const REFRESH_INTERVAL_MS = 2500;
const SECTION_IDS = [
  "overview",
  "servers",
  "architecture",
  "simulator",
  "logs",
];

export default function DashboardPage() {
  const [health, setHealth] = useState(null);
  const [stats, setStats] = useState(null);
  const [logs, setLogs] = useState([]);
  const [logLimit, setLogLimit] = useState(25);
  const [activeSection, setActiveSection] = useState("overview");

  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastUpdated, setLastUpdated] = useState("");
  const [apiError, setApiError] = useState(null);

  const [actionLoading, setActionLoading] = useState(null);
  const [actionError, setActionError] = useState(null);

  const loadDashboardData = useCallback(
    async (showSpinner = false) => {
      if (showSpinner) {
        setIsRefreshing(true);
      }

      try {
        const [healthData, statsData, logsData] = await Promise.all([
          fetchHealth(),
          fetchStats(),
          fetchLogs(logLimit),
        ]);

        setHealth(healthData);
        setStats(statsData);
        setLogs(logsData.logs || []);
        setApiError(null);
        setLastUpdated(new Date().toLocaleTimeString());
      } catch (err) {
        setApiError(
          err.message || `Unable to reach Flask API at ${API_BASE_URL}.`
        );
      } finally {
        setIsInitialLoading(false);
        setIsRefreshing(false);
      }
    },
    [logLimit]
  );

  useEffect(() => {
    loadDashboardData(true);
  }, [loadDashboardData]);

  useEffect(() => {
    if (!autoRefresh) {
      return undefined;
    }
    const timer = setInterval(() => {
      loadDashboardData(false);
    }, REFRESH_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [autoRefresh, loadDashboardData]);

  useEffect(() => {
    const elements = SECTION_IDS.map((id) =>
      document.getElementById(id)
    ).filter(Boolean);

    if (elements.length === 0 || typeof IntersectionObserver === "undefined") {
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: "-20% 0px -55% 0px", threshold: [0.1, 0.4] }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const handleStartServer = async (serverId) => {
    setActionLoading(serverId);
    setActionError(null);
    try {
      await startBackendServer(serverId);
      await loadDashboardData(false);
    } catch (err) {
      setActionError(err.message || `Could not start Server ${serverId}.`);
    } finally {
      setActionLoading(null);
    }
  };

  const handleStopServer = async (serverId) => {
    setActionLoading(serverId);
    setActionError(null);
    try {
      await stopBackendServer(serverId);
      await loadDashboardData(false);
    } catch (err) {
      setActionError(err.message || `Could not stop Server ${serverId}.`);
    } finally {
      setActionLoading(null);
    }
  };

  const servers = health?.servers || [];

  return (
    <div className="min-h-screen bg-[#070d19] text-slate-100 flex">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        health={health}
        apiDisconnected={Boolean(apiError)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <Header
          health={health}
          apiError={apiError}
          isRefreshing={isRefreshing}
          autoRefresh={autoRefresh}
          lastUpdated={lastUpdated}
          activeSection={activeSection}
          onSelectSection={setActiveSection}
          onToggleAutoRefresh={() => setAutoRefresh((prev) => !prev)}
          onManualRefresh={() => loadDashboardData(true)}
        />

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
          {apiError && (
            <div
              role="alert"
              className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
            >
              <div>
                <h2 className="text-sm font-semibold text-rose-300">
                  Flask API Connection Error
                </h2>
                <p className="text-xs text-rose-200/90 mt-1">{apiError}</p>
                <p className="text-xs font-mono text-slate-400 mt-1">
                  Start API: python backend/app.py
                </p>
              </div>
              <button
                type="button"
                onClick={() => loadDashboardData(true)}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white shrink-0 transition-colors"
              >
                Retry Connection
              </button>
            </div>
          )}

          <OverviewSection
            stats={stats}
            health={health}
            apiDisconnected={Boolean(apiError)}
            isLoading={isInitialLoading}
          />

          <ServerStatusCards
            servers={servers}
            distribution={stats?.distribution}
            actionLoading={actionLoading}
            actionError={actionError}
            apiDisconnected={Boolean(apiError)}
            onStartServer={handleStartServer}
            onStopServer={handleStopServer}
          />

          <NetworkArchitecture
            health={health}
            servers={servers}
            apiDisconnected={Boolean(apiError)}
          />

          <ClientSimulator
            apiDisconnected={Boolean(apiError)}
            onRequestSent={() => loadDashboardData(false)}
          />

          <RequestLogsTable
            logs={logs}
            limit={logLimit}
            isLoading={isInitialLoading}
            onLimitChange={setLogLimit}
          />
        </main>

        <footer className="border-t border-[#1a2742] bg-[#0b1324] py-4 px-4 text-center text-xs text-slate-500">
          Network Load Balancer Simulator &bull; Flask API ({API_BASE_URL}) &bull; TCP Load Balancer (127.0.0.1:9000)
        </footer>
      </div>
    </div>
  );
}
