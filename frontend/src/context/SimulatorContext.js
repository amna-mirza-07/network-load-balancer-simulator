"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  API_BASE_URL,
  fetchAnalytics,
  fetchBurstStatus,
  fetchConfig,
  fetchHealth,
  fetchIncidents,
  fetchLogs,
  fetchStats,
  resetDemoState,
  restartAllServers,
  simulateRequest,
  startBackendServer,
  startBurst,
  stopBackendServer,
  updateConfig,
} from "../lib/api";

const REFRESH_INTERVAL_MS = 2500;

export const SPEED_PRESETS = {
  slow: {
    key: "slow",
    label: "Slow",
    preHopMs: 520,
    postHopMs: 880,
    animDurationSec: 0.8,
    burstPollMs: 380,
    burstPaceMs: 130,
  },
  normal: {
    key: "normal",
    label: "Normal",
    preHopMs: 240,
    postHopMs: 440,
    animDurationSec: 0.42,
    burstPollMs: 240,
    burstPaceMs: 45,
  },
  fast: {
    key: "fast",
    label: "Fast",
    preHopMs: 90,
    postHopMs: 160,
    animDurationSec: 0.18,
    burstPollMs: 160,
    burstPaceMs: 18,
  },
};

const SimulatorContext = createContext(null);

export function SimulatorProvider({ children }) {
  const [health, setHealth] = useState(null);
  const [stats, setStats] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [incidents, setIncidents] = useState([]);
  const [config, setConfig] = useState(null);
  const [logs, setLogs] = useState([]);
  const [totalLogs, setTotalLogs] = useState(0);

  const [logLimit, setLogLimit] = useState(10);
  const [logOffset, setLogOffset] = useState(0);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [serverFilter, setServerFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const [lastRoutedServer, setLastRoutedServer] = useState(null);
  const [liveBatch, setLiveBatch] = useState(null);
  const [demoBusy, setDemoBusy] = useState(false);
  const [demoBanner, setDemoBanner] = useState(null);

  const [speed, setSpeed] = useState("slow");
  const [isPaused, setIsPaused] = useState(false);

  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastUpdated, setLastUpdated] = useState("");
  const [apiError, setApiError] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);
  const [actionError, setActionError] = useState(null);

  const isMountedRef = useRef(true);
  const pausedRef = useRef(false);
  const speedRef = useRef("slow");
  const runTokenRef = useRef(0);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    pausedRef.current = isPaused;
  }, [isPaused]);

  const togglePause = useCallback(() => {
    setIsPaused((prev) => {
      const next = !prev;
      pausedRef.current = next;
      return next;
    });
  }, []);

  const clearPause = useCallback(() => {
    pausedRef.current = false;
    setIsPaused(false);
  }, []);

  const waitStep = useCallback(async (ms, token) => {
    const stepMs = 70;
    let remaining = ms;
    while (isMountedRef.current && runTokenRef.current === token) {
      if (pausedRef.current) {
        await new Promise((r) => setTimeout(r, stepMs));
        continue;
      }
      if (remaining <= 0) break;
      const chunk = Math.min(remaining, stepMs);
      await new Promise((r) => setTimeout(r, chunk));
      remaining -= chunk;
    }
    return isMountedRef.current && runTokenRef.current === token;
  }, []);

  const waitWhilePaused = useCallback(async (token) => {
    while (
      isMountedRef.current &&
      runTokenRef.current === token &&
      pausedRef.current
    ) {
      await new Promise((r) => setTimeout(r, 80));
    }
    return isMountedRef.current && runTokenRef.current === token;
  }, []);

  const loadDashboardData = useCallback(
    async (showSpinner = false) => {
      if (showSpinner) setIsRefreshing(true);
      try {
        const [
          healthData,
          statsData,
          analyticsData,
          incidentsData,
          configData,
          logsData,
        ] = await Promise.all([
          fetchHealth(),
          fetchStats(),
          fetchAnalytics(),
          fetchIncidents(30),
          fetchConfig(),
          fetchLogs({
            limit: logLimit,
            offset: logOffset,
            status: statusFilter,
            server: serverFilter,
            search: searchQuery,
          }),
        ]);

        if (!isMountedRef.current) return;

        const tableLogs = logsData.logs || [];
        setHealth(healthData);
        setStats(statsData);
        setAnalytics(analyticsData);
        setIncidents(incidentsData.incidents || []);
        setConfig(configData);
        setLogs(tableLogs);
        setTotalLogs(logsData.total ?? tableLogs.length);
        setApiError(null);
        setLastUpdated(new Date().toLocaleTimeString());

        const latestSuccess = tableLogs.find(
          (item) =>
            item.status === "SUCCESS" &&
            item.selected_server &&
            item.selected_server !== "None"
        );
        if (latestSuccess) {
          setLastRoutedServer((prev) => prev || latestSuccess.selected_server);
        }
      } catch (err) {
        if (!isMountedRef.current) return;
        setApiError(
          err.message || `Unable to reach Flask API at ${API_BASE_URL}.`
        );
      } finally {
        if (isMountedRef.current) {
          setIsInitialLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [logLimit, logOffset, statusFilter, serverFilter, searchQuery]
  );

  useEffect(() => {
    loadDashboardData(true);
  }, [loadDashboardData]);

  useEffect(() => {
    if (!autoRefresh) return undefined;
    const timer = setInterval(
      () => loadDashboardData(false),
      REFRESH_INTERVAL_MS
    );
    return () => clearInterval(timer);
  }, [autoRefresh, loadDashboardData]);

  const handleStartServer = useCallback(
    async (serverId) => {
      setActionLoading(serverId);
      setActionError(null);
      try {
        const res = await startBackendServer(serverId);
        setDemoBanner({ tone: "ok", text: res.message });
        await loadDashboardData(false);
        return res;
      } catch (err) {
        setActionError(err.message || `Could not start Server ${serverId}.`);
        throw err;
      } finally {
        setActionLoading(null);
      }
    },
    [loadDashboardData]
  );

  const handleStopServer = useCallback(
    async (serverId) => {
      setActionLoading(serverId);
      setActionError(null);
      try {
        const res = await stopBackendServer(serverId);
        setDemoBanner({
          tone: "warn",
          text: `${res.server} is offline. ${res.failure_reason || "Connection refused."}`,
        });
        await loadDashboardData(false);
        return res;
      } catch (err) {
        setActionError(err.message || `Could not stop Server ${serverId}.`);
        throw err;
      } finally {
        setActionLoading(null);
      }
    },
    [loadDashboardData]
  );

  const handleRestartAll = useCallback(async () => {
    setDemoBusy(true);
    try {
      const res = await restartAllServers();
      setDemoBanner({
        tone: res.online_servers === 3 ? "ok" : "warn",
        text: `${res.online_servers}/3 backend servers online.`,
      });
      await loadDashboardData(false);
      return res;
    } catch (err) {
      setDemoBanner({ tone: "error", text: err.message });
      throw err;
    } finally {
      setDemoBusy(false);
    }
  }, [loadDashboardData]);

  const handleSaveConfig = useCallback(async (newCfg) => {
    const updated = await updateConfig(newCfg);
    setConfig(updated);
    return updated;
  }, []);

  const cancelAndClearBatch = useCallback(async (restoreServers = false) => {
    runTokenRef.current += 1;
    clearPause();
    setDemoBusy(false);
    setLiveBatch(null);
    setDemoBanner(null);
    try {
      await resetDemoState();
      if (restoreServers) {
        await restartAllServers();
      }
      await loadDashboardData(false);
    } catch {
      // ignore if disconnected
    }
  }, [clearPause, loadDashboardData]);

  const startLiveDispatch = useCallback(
    async (baseMessage, count, options = {}) => {
      const token = options.token ?? ++runTokenRef.current;
      clearPause();

      let latestHealth = health;
      try {
        latestHealth = await fetchHealth();
        if (isMountedRef.current) setHealth(latestHealth);
      } catch {
        // handled downstream
      }

      if (runTokenRef.current !== token) return null;

      const offlineServers = (latestHealth?.servers || [])
        .filter((s) => s.status === "OFFLINE")
        .map((s) => s.name);

      if (count > 25) {
        const preset = SPEED_PRESETS[speedRef.current] || SPEED_PRESETS.slow;
        const paceMs = count >= 120 ? Math.min(preset.burstPaceMs, 45) : preset.burstPaceMs;
        const started = await startBurst(baseMessage, count, paceMs);
        let packetSeq = 1;
        let finalBatch = null;

        while (isMountedRef.current && runTokenRef.current === token) {
          const canProceed = await waitWhilePaused(token);
          if (!canProceed) return null;

          const job = await fetchBurstStatus(started.job_id);
          if (runTokenRef.current !== token) return null;
          packetSeq += 1;

          const mappedRequests = (job.requests || []).map((r) => ({
            ...r,
            status: r.status === "WAITING" ? "WAITING" : r.status,
          }));

          const mappedStats = {};
          Object.entries(job.server_stats || {}).forEach(([name, stat]) => {
            mappedStats[name] = {
              ...stat,
              activeStatus: stat.offline
                ? "UNAVAILABLE"
                : job.is_running && job.active_server === name
                ? `RECEIVING #${job.active_seq || ""}`
                : stat.workload_status?.toUpperCase() || "READY",
            };
          });

          if (job.active_server && !offlineServers.includes(job.active_server)) {
            setLastRoutedServer(job.active_server);
          }

          finalBatch = {
            isRunning: job.is_running,
            phase: job.is_running
              ? job.active_server
                ? "to_server"
                : "to_lb"
              : "completed",
            currentIndex: job.current_index,
            totalCount: job.incoming,
            activeSeq: job.active_seq,
            activeServer: job.active_server,
            packetKey: packetSeq,
            processing: job.processing,
            waiting: job.waiting,
            queue_length: job.queue_length,
            completed: job.completed,
            failed: job.failed,
            rejected: job.rejected ?? 0,
            max_queue_limit: job.max_queue_limit,
            avg_response_time_ms: job.avg_response_time_ms,
            workload_status: job.workload_status,
            warnings: job.warnings || [],
            offlineSkippedServers: job.offline_servers || offlineServers,
            serverStats: mappedStats,
            requests: mappedRequests,
          };
          setLiveBatch(finalBatch);

          if (!job.is_running) break;
          const activePreset = SPEED_PRESETS[speedRef.current] || SPEED_PRESETS.slow;
          const ok = await waitStep(activePreset.burstPollMs, token);
          if (!ok) return null;
        }

        setLogOffset(0);
        await loadDashboardData(false);
        return finalBatch;
      }

      // Sequential presentation stream for 1..25 requests
      const initialRequests = Array.from({ length: count }, (_, idx) => ({
        seq: idx + 1,
        message: count === 1 ? baseMessage : `${baseMessage} #${idx + 1}`,
        status: "WAITING",
        request_id: null,
        selected_server: null,
        response: null,
        response_time_ms: null,
      }));

      const initialServerStats = {
        "Server 1": {
          received: 0,
          success: 0,
          failed: 0,
          request_numbers: [],
          activeStatus: offlineServers.includes("Server 1") ? "UNAVAILABLE" : "IDLE",
        },
        "Server 2": {
          received: 0,
          success: 0,
          failed: 0,
          request_numbers: [],
          activeStatus: offlineServers.includes("Server 2") ? "UNAVAILABLE" : "IDLE",
        },
        "Server 3": {
          received: 0,
          success: 0,
          failed: 0,
          request_numbers: [],
          activeStatus: offlineServers.includes("Server 3") ? "UNAVAILABLE" : "IDLE",
        },
      };

      let packetSeq = 1;
      let workingState = {
        isRunning: true,
        phase: "to_lb",
        currentIndex: 1,
        totalCount: count,
        activeSeq: 1,
        activeServer: null,
        packetKey: packetSeq,
        processing: 0,
        waiting: count,
        queue_length: count,
        completed: 0,
        failed: 0,
        rejected: 0,
        max_queue_limit: config?.max_queue_limit ?? 50,
        avg_response_time_ms: null,
        workload_status: offlineServers.length === 3 ? "Unavailable" : "Healthy",
        warnings: [],
        requests: initialRequests,
        serverStats: initialServerStats,
        offlineSkippedServers: offlineServers,
      };

      setLiveBatch(workingState);

      for (let idx = 0; idx < count; idx++) {
        const canProceed = await waitWhilePaused(token);
        if (!canProceed) return null;

        const reqMessage = initialRequests[idx].message;
        packetSeq += 1;

        workingState = {
          ...workingState,
          phase: "to_lb",
          currentIndex: idx + 1,
          activeSeq: idx + 1,
          activeServer: null,
          packetKey: packetSeq,
          processing: 1,
          waiting: Math.max(0, count - idx - 1),
          queue_length: Math.max(0, count - idx - 1),
          requests: workingState.requests.map((r, rIdx) =>
            rIdx === idx ? { ...r, status: "PROCESSING" } : r
          ),
        };
        setLiveBatch(workingState);

        const activePreset = SPEED_PRESETS[speedRef.current] || SPEED_PRESETS.slow;
        const okPre = await waitStep(activePreset.preHopMs, token);
        if (!okPre) return null;

        const { data } = await simulateRequest(reqMessage, 1);
        if (!isMountedRef.current || runTokenRef.current !== token) return null;

        const assigned = data.selected_server;
        const isSuccess = data.status === "SUCCESS";
        const hasServer =
          assigned && workingState.serverStats[assigned] !== undefined;

        packetSeq += 1;
        const nextServerStats = { ...workingState.serverStats };

        Object.keys(nextServerStats).forEach((name) => {
          if (!offlineServers.includes(name)) {
            nextServerStats[name] = {
              ...nextServerStats[name],
              activeStatus: nextServerStats[name].received > 0 ? "READY" : "IDLE",
            };
          }
        });

        if (hasServer) {
          const prev = nextServerStats[assigned];
          nextServerStats[assigned] = {
            ...prev,
            received: prev.received + 1,
            success: prev.success + (isSuccess ? 1 : 0),
            failed: prev.failed + (isSuccess ? 0 : 1),
            request_numbers: [...prev.request_numbers, idx + 1],
            activeStatus: isSuccess ? `RECEIVING #${idx + 1}` : "FAILED",
          };
        }

        if (isSuccess && hasServer) {
          setLastRoutedServer(assigned);
        }

        const nextRequests = workingState.requests.map((r, rIdx) =>
          rIdx === idx
            ? {
                ...r,
                status: isSuccess ? "COMPLETED" : "FAILED",
                request_id: data.request_id,
                selected_server: assigned,
                response: data.response,
                response_time_ms: data.response_time_ms,
              }
            : r
        );

        const timed = nextRequests
          .map((r) => r.response_time_ms)
          .filter((v) => typeof v === "number");
        const avgMs =
          timed.length > 0
            ? Number((timed.reduce((a, b) => a + b, 0) / timed.length).toFixed(2))
            : null;

        workingState = {
          ...workingState,
          phase: hasServer ? "to_server" : "to_lb",
          activeSeq: idx + 1,
          activeServer: hasServer ? assigned : null,
          packetKey: packetSeq,
          processing: 0,
          completed: nextRequests.filter((r) => r.status === "COMPLETED").length,
          failed: nextRequests.filter((r) => r.status === "FAILED").length,
          avg_response_time_ms: avgMs,
          serverStats: nextServerStats,
          requests: nextRequests,
        };
        setLiveBatch(workingState);

        const postPreset = SPEED_PRESETS[speedRef.current] || SPEED_PRESETS.slow;
        const okPost = await waitStep(postPreset.postHopMs, token);
        if (!okPost) return null;
      }

      if (!isMountedRef.current || runTokenRef.current !== token) return null;

      const finalServerStats = { ...workingState.serverStats };
      Object.keys(finalServerStats).forEach((name) => {
        if (!offlineServers.includes(name)) {
          finalServerStats[name] = {
            ...finalServerStats[name],
            activeStatus: finalServerStats[name].received > 0 ? "COMPLETED" : "IDLE",
          };
        }
      });

      const finished = {
        ...workingState,
        isRunning: false,
        phase: "completed",
        waiting: 0,
        queue_length: 0,
        serverStats: finalServerStats,
      };
      setLiveBatch(finished);
      setLogOffset(0);
      await loadDashboardData(false);
      return finished;
    },
    [clearPause, config?.max_queue_limit, health, loadDashboardData, waitStep, waitWhilePaused]
  );

  const runCaseStudy = useCallback(
    async (slug, opts = {}) => {
      const token = ++runTokenRef.current;
      clearPause();
      setDemoBusy(true);

      try {
        if (slug === "normal-load") {
          setDemoBanner({ tone: "ok", text: "Ensuring all 3 backend servers are online…" });
          await restartAllServers();
          if (!(await waitStep(1800, token))) return;
          setDemoBanner({ tone: "ok", text: "Sending 9 numbered requests via Round Robin." });
          const res = await startLiveDispatch("Scenario 1 Normal", 9, { token });
          if (res && runTokenRef.current === token) {
            setDemoBanner({ tone: "ok", text: "Normal Round Robin distribution completed across Servers 1–3." });
          }
        } else if (slug === "single-failure") {
          const targetId = Number(opts.targetServerId || 2);
          const count = Number(opts.requestCount || 9);
          setDemoBanner({ tone: "warn", text: `Preparing pool and stopping Server ${targetId}…` });
          await restartAllServers();
          const stopRes = await stopBackendServer(targetId);
          if (!(await waitStep(1800, token))) return;
          await loadDashboardData(false);
          setDemoBanner({
            tone: "warn",
            text: `${stopRes.server} is offline (${stopRes.failure_reason || "Connection refused."}). Redirecting traffic to healthy servers.`,
          });
          await startLiveDispatch("Scenario 2 Failover", count, { token });
        } else if (slug === "server-overloading") {
          const count = Math.max(10, Math.min(300, Number(opts.requestCount || 50)));
          setDemoBanner({ tone: "warn", text: "Stopping Servers 1 & 2 to isolate traffic on Server 3…" });
          await startBackendServer(3);
          await stopBackendServer(1);
          await stopBackendServer(2);
          if (!(await waitStep(1600, token))) return;
          await loadDashboardData(false);
          setDemoBanner({
            tone: "warn",
            text: `Sending ${count} concurrent TCP requests to Server 3.`,
          });
          await startLiveDispatch("Scenario 3 Overload", count, { token });
        } else if (slug === "complete-failure") {
          const count = Math.max(1, Math.min(6, Number(opts.requestCount || 1)));
          setDemoBanner({ tone: "error", text: "Stopping all 3 backend servers…" });
          await stopBackendServer(1);
          await stopBackendServer(2);
          await stopBackendServer(3);
          if (!(await waitStep(1800, token))) return;
          await loadDashboardData(false);
          setDemoBanner({
            tone: "error",
            text: "No healthy backend servers available. Incoming TCP request returns HTTP 503.",
          });
          await startLiveDispatch("Scenario 4 Outage", count, { token });
        } else if (slug === "server-recovery") {
          const simulateOutageFirst = opts.simulateOutageFirst !== false;
          if (simulateOutageFirst) {
            setDemoBanner({ tone: "warn", text: "Simulating Server 2 & Server 3 failure before recovery…" });
            await startBackendServer(1);
            await stopBackendServer(2);
            await stopBackendServer(3);
            if (!(await waitStep(1500, token))) return;
            await loadDashboardData(false);
          }
          setDemoBanner({ tone: "ok", text: "Restarting failed servers and running TCP health checks…" });
          await restartAllServers();
          if (!(await waitStep(2000, token))) return;
          await loadDashboardData(false);
          setDemoBanner({ tone: "ok", text: "All servers recovered successfully. Verifying Round Robin restoration." });
          await startLiveDispatch("Scenario 5 Recovery", 6, { token });
        }
      } catch (err) {
        if (runTokenRef.current === token) {
          setDemoBanner({ tone: "error", text: err.message || "Scenario execution error." });
        }
      } finally {
        if (isMountedRef.current && runTokenRef.current === token) {
          setDemoBusy(false);
        }
      }
    },
    [clearPause, loadDashboardData, startLiveDispatch, waitStep]
  );

  const activePreset = SPEED_PRESETS[speed] || SPEED_PRESETS.slow;

  const value = {
    health,
    stats,
    analytics,
    incidents,
    config,
    logs,
    totalLogs,
    logLimit,
    logOffset,
    statusFilter,
    serverFilter,
    searchQuery,
    setLogLimit,
    setLogOffset,
    setStatusFilter,
    setServerFilter,
    setSearchQuery,
    lastRoutedServer,
    liveBatch,
    setLiveBatch,
    demoBusy,
    demoBanner,
    setDemoBanner,
    speed,
    setSpeed,
    isPaused,
    togglePause,
    clearPause,
    animDurationSec: activePreset.animDurationSec,
    isInitialLoading,
    isRefreshing,
    autoRefresh,
    setAutoRefresh,
    lastUpdated,
    apiError,
    actionLoading,
    actionError,
    loadDashboardData,
    handleStartServer,
    handleStopServer,
    handleRestartAll,
    handleSaveConfig,
    cancelAndClearBatch,
    startLiveDispatch,
    runCaseStudy,
  };

  return (
    <SimulatorContext.Provider value={value}>
      {children}
    </SimulatorContext.Provider>
  );
}

export function useSimulator() {
  const ctx = useContext(SimulatorContext);
  if (!ctx) {
    throw new Error("useSimulator must be used inside SimulatorProvider");
  }
  return ctx;
}
