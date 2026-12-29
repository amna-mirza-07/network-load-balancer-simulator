const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

async function requestJson(path, options = {}) {
  const url = `${API_BASE_URL}${path}`;
  const controller = new AbortController();
  const timeoutMs = options.timeoutMs || 8000;
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const headers = { ...(options.headers || {}) };
  if (options.body && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  let response;
  try {
    response = await fetch(url, {
      cache: "no-store",
      signal: controller.signal,
      ...options,
      headers,
    });
  } catch (_networkError) {
    throw new Error(
      `Cannot connect to Flask API at ${API_BASE_URL}. Make sure backend/app.py is running.`
    );
  } finally {
    clearTimeout(timeoutId);
  }

  let data = null;
  try {
    data = await response.json();
  } catch (_parseError) {
    data = null;
  }

  return { ok: response.ok, status: response.status, data };
}

export async function fetchHealth() {
  const res = await requestJson("/api/health");
  if (!res.ok) {
    throw new Error(res.data?.error || `Health check failed (HTTP ${res.status})`);
  }
  return res.data;
}

export async function fetchServers() {
  const res = await requestJson("/api/servers");
  if (!res.ok) {
    throw new Error(res.data?.error || `Failed to load servers (HTTP ${res.status})`);
  }
  return res.data;
}

export async function fetchStats() {
  const res = await requestJson("/api/stats");
  if (!res.ok) {
    throw new Error(res.data?.error || `Failed to load statistics (HTTP ${res.status})`);
  }
  return res.data;
}

export async function fetchAnalytics() {
  const res = await requestJson("/api/analytics");
  if (!res.ok) {
    throw new Error(res.data?.error || `Failed to load analytics (HTTP ${res.status})`);
  }
  return res.data;
}

export async function fetchIncidents(limit = 30) {
  const res = await requestJson(`/api/incidents?limit=${encodeURIComponent(limit)}`);
  if (!res.ok) {
    throw new Error(res.data?.error || `Failed to load incidents (HTTP ${res.status})`);
  }
  return res.data;
}

export async function fetchConfig() {
  const res = await requestJson("/api/config");
  if (!res.ok) {
    throw new Error(res.data?.error || `Failed to load config (HTTP ${res.status})`);
  }
  return res.data;
}

export async function updateConfig(config) {
  const res = await requestJson("/api/config", {
    method: "POST",
    body: JSON.stringify(config),
  });
  if (!res.ok) {
    throw new Error(res.data?.error || `Failed to update config (HTTP ${res.status})`);
  }
  return res.data;
}

export async function fetchLogs(params = 25) {
  let query;
  if (typeof params === "number") {
    query = `limit=${encodeURIComponent(params)}`;
  } else {
    const searchParams = new URLSearchParams();
    searchParams.set("limit", String(params?.limit ?? 25));
    searchParams.set("offset", String(params?.offset ?? 0));
    if (params?.status && params.status !== "ALL") {
      searchParams.set("status", params.status);
    }
    if (params?.server && params.server !== "ALL") {
      searchParams.set("server", params.server);
    }
    if (params?.search && params.search.trim()) {
      searchParams.set("search", params.search.trim());
    }
    query = searchParams.toString();
  }

  const res = await requestJson(`/api/logs?${query}`);
  if (!res.ok) {
    throw new Error(res.data?.error || `Failed to load logs (HTTP ${res.status})`);
  }
  return res.data;
}

export async function simulateRequest(message, count = 1) {
  const res = await requestJson("/api/simulate", {
    method: "POST",
    body: JSON.stringify({ message, count }),
  });

  if ((!res.ok && res.status !== 503) || !res.data) {
    throw new Error(res.data?.error || `Simulation failed (HTTP ${res.status})`);
  }

  return { status: res.status, data: res.data };
}

export async function startBurst(message, count, paceMs = 20) {
  const res = await requestJson("/api/burst", {
    method: "POST",
    body: JSON.stringify({ message, count, pace_ms: paceMs }),
  });
  if (!res.ok || !res.data) {
    throw new Error(res.data?.error || `Failed to start burst (HTTP ${res.status})`);
  }
  return res.data;
}

export async function fetchBurstStatus(jobId) {
  const res = await requestJson(`/api/burst/${encodeURIComponent(jobId)}`);
  if (!res.ok || !res.data) {
    throw new Error(res.data?.error || `Failed to read burst job (HTTP ${res.status})`);
  }
  return res.data;
}

export async function startBackendServer(serverId) {
  const res = await requestJson(`/api/servers/${serverId}/start`, {
    method: "POST",
    timeoutMs: 12000,
  });
  if (!res.ok) {
    throw new Error(res.data?.error || `Failed to start Server ${serverId}`);
  }
  return res.data;
}

export async function stopBackendServer(serverId) {
  const res = await requestJson(`/api/servers/${serverId}/stop`, {
    method: "POST",
    timeoutMs: 12000,
  });
  if (!res.ok) {
    throw new Error(res.data?.error || `Failed to stop Server ${serverId}`);
  }
  return res.data;
}

export async function restartAllServers() {
  const res = await requestJson("/api/servers/restart-all", {
    method: "POST",
    timeoutMs: 20000,
  });
  if (!res.ok) {
    throw new Error(res.data?.error || "Failed to restart backend servers");
  }
  return res.data;
}

export async function resetDemoState() {
  const res = await requestJson("/api/demo/reset", {
    method: "POST",
  });
  if (!res.ok) {
    throw new Error(res.data?.error || "Failed to reset demo state");
  }
  return res.data;
}

export { API_BASE_URL };
