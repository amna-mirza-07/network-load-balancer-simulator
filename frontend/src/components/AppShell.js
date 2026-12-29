"use client";

import Sidebar from "./Sidebar";
import Header from "./Header";
import { useSimulator } from "../context/SimulatorContext";
import { API_BASE_URL } from "../lib/api";

export default function AppShell({ children }) {
  const {
    health,
    apiError,
    isRefreshing,
    autoRefresh,
    lastUpdated,
    setAutoRefresh,
    loadDashboardData,
  } = useSimulator();

  return (
    <div className="min-h-screen bg-[#050807] text-slate-100 flex">
      <Sidebar health={health} apiDisconnected={Boolean(apiError)} />

      <div className="flex-1 min-w-0 flex flex-col">
        <Header
          health={health}
          apiError={apiError}
          isRefreshing={isRefreshing}
          autoRefresh={autoRefresh}
          lastUpdated={lastUpdated}
          onToggleAutoRefresh={() => setAutoRefresh((prev) => !prev)}
          onManualRefresh={() => loadDashboardData(true)}
        />

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6">
          {apiError && (
            <div
              role="alert"
              className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
            >
              <div>
                <h2 className="text-sm font-semibold text-rose-300">
                  Flask API Connection Error
                </h2>
                <p className="text-xs text-rose-200/80 mt-0.5">{apiError}</p>
              </div>
              <button
                type="button"
                onClick={() => loadDashboardData(true)}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-rose-700 hover:bg-rose-600 text-white shrink-0 transition-colors"
              >
                Retry Connection
              </button>
            </div>
          )}

          {children}
        </main>

        <footer className="border-t border-[#17241d] bg-[#050807] py-3.5 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-zinc-500">
            <span>Network Load Balancer Simulator &bull; Black + Emerald NOC</span>
            <span className="font-mono">
              Flask API: {API_BASE_URL} &bull; TCP LB: 127.0.0.1:9000
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}
