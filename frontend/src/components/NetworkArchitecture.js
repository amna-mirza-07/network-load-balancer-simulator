"use client";

/* ─────────────────────────────────────────────────────────────────────────
   NetworkArchitecture (Interactive Network Topology)
   Live Layer 4 TCP proxy topology:
     TCP Client  →  Load Balancer (127.0.0.1:9000)  →  Server 1 (9001)
                                                      →  Server 2 (9002)
                                                      →  Server 3 (9003)
   All 3 backend rows are 78px tall with 12px gaps (total 258px),
   aligning with SVG fan-out targets at y = 39, 129, 219.
───────────────────────────────────────────────────────────────────────── */

function statusStyle(state, workload, isRouted) {
  if (state === "OFFLINE") {
    return {
      text: "text-rose-400",
      dot: "bg-rose-400",
      border: "border-rose-500/45",
      bg: "bg-rose-500/[0.06]",
    };
  }
  if (
    state === "RECOVERING" ||
    workload === "High Load" ||
    workload === "Overloaded"
  ) {
    return {
      text: "text-amber-300",
      dot: "bg-amber-400 dot-pulse",
      border: "border-amber-500/55 shadow-[0_0_14px_rgba(245,158,11,0.16)]",
      bg: "bg-amber-500/[0.08]",
    };
  }
  if (state === "ONLINE" && isRouted) {
    return {
      text: "text-emerald-300",
      dot: "bg-emerald-400 dot-pulse",
      border: "border-emerald-400 shadow-[0_0_18px_rgba(16,185,129,0.28)]",
      bg: "bg-emerald-500/15",
    };
  }
  if (state === "ONLINE") {
    return {
      text: "text-emerald-400",
      dot: "bg-emerald-400 dot-pulse",
      border: "border-emerald-500/35",
      bg: "bg-emerald-500/[0.06]",
    };
  }
  return {
    text: "text-zinc-400",
    dot: "bg-zinc-500",
    border: "border-[#1a2a22]",
    bg: "bg-[#070b09]",
  };
}

function FanSVG({
  serverStatuses,
  lastRoutedServer,
  flowPhase,
  activeSeq,
  packetKey,
  animDurationSec = 0.75,
}) {
  const targetY = [39, 129, 219];

  return (
    <svg
      viewBox="0 0 120 258"
      fill="none"
      className="hidden lg:block w-full h-[258px] overflow-visible"
      aria-hidden="true"
    >
      {serverStatuses.map((s, idx) => {
        const y = targetY[idx] ?? 129;
        const isOnlineOrRecovering =
          s.state === "ONLINE" || s.state === "RECOVERING";
        const isBusyLoad =
          s.workload === "High Load" || s.workload === "Overloaded";
        const isRouted = isOnlineOrRecovering && lastRoutedServer === s.name;
        const isOffline = s.state === "OFFLINE";
        const isActivePacket = isRouted && flowPhase === "to_server";

        const stroke = isOffline
          ? "#f43f5e"
          : s.state === "RECOVERING" || isBusyLoad
          ? "#f59e0b"
          : isRouted
          ? "#34d399"
          : s.state === "ONLINE"
          ? "#10b981"
          : "#273830";

        const strokeWidth = isRouted ? 2.75 : 1.75;
        const opacity = isOffline ? 0.45 : isRouted ? 1 : 0.7;
        const pathD = `M 0 129 C 48 129, 62 ${y}, 109 ${y}`;

        return (
          <g
            key={s.name}
            opacity={opacity}
            style={
              isRouted && !isOffline
                ? { filter: "drop-shadow(0 0 6px rgba(16,185,129,0.75))" }
                : undefined
            }
          >
            <path
              d={pathD}
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeDasharray={isOffline ? "5 4" : undefined}
              strokeLinecap="round"
            />
            {isRouted && !isActivePacket && (
              <path
                d={pathD}
                stroke="#a7f3d0"
                strokeWidth={2}
                strokeLinecap="round"
                className="route-flow"
              />
            )}
            {isActivePacket && (
              <>
                <path
                  key={`beam-${s.name}-${packetKey}`}
                  d={pathD}
                  pathLength="100"
                  stroke="#a7f3d0"
                  strokeWidth={4}
                  strokeLinecap="round"
                  className="packet-beam"
                />
                {activeSeq != null && (
                  <g key={`particle-${s.name}-${packetKey}`}>
                    <animateMotion
                      dur={`${animDurationSec}s`}
                      repeatCount="1"
                      fill="freeze"
                      path={pathD}
                    />
                    <circle r="11" fill="#10b981" stroke="#ecfdf5" strokeWidth="1.5" />
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill="#050807"
                      fontSize="8.5"
                      fontWeight="700"
                      fontFamily="monospace"
                    >
                      #{activeSeq}
                    </text>
                  </g>
                )}
              </>
            )}
            <polygon
              points={`105,${y - 4.5} 116,${y} 105,${y + 4.5}`}
              fill={stroke}
            />
          </g>
        );
      })}
    </svg>
  );
}

function ClientNode({ flowPhase, liveBatch }) {
  const isSendingToLb = flowPhase === "to_lb";

  return (
    <div
      className={`rounded-xl bg-[#070b09] border p-4 h-[258px] flex flex-col justify-between transition-all duration-200 ${
        isSendingToLb
          ? "border-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.25)]"
          : "border-[#1a2a22]"
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
          Client Tier
        </span>
        <span className="text-[10px] font-mono text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 rounded">
          TCP Client
        </span>
      </div>

      <div>
        <div className="h-9 w-9 rounded-lg bg-[#0d1612] border border-emerald-500/25 flex items-center justify-center mb-3">
          <svg className="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.75}
              d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
            />
          </svg>
        </div>
        <p className="text-sm font-semibold text-white">Client Application</p>
        <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
          {liveBatch?.isRunning
            ? `Sending request #${liveBatch.currentIndex} of ${liveBatch.totalCount}…`
            : "Simulator UI or CLI client.py"}
        </p>
      </div>

      <div className="pt-2.5 border-t border-[#17241d]">
        <p className="text-[11px] font-mono text-zinc-400">
          Target &rarr; <span className="text-emerald-300">127.0.0.1:9000</span>
        </p>
      </div>
    </div>
  );
}

function LoadBalancerNode({ lbStatus, flowPhase, liveBatch }) {
  const isOnline = lbStatus === "ONLINE";
  const isUnknown = lbStatus === "UNKNOWN";
  const isActive = (flowPhase === "to_lb" || flowPhase === "to_server") && isOnline;

  return (
    <div
      className={`rounded-xl bg-[#09120e] p-4 h-[258px] flex flex-col justify-between border-2 transition-all duration-200 ${
        isActive
          ? "border-emerald-400 shadow-[0_0_24px_rgba(16,185,129,0.28)]"
          : isOnline
          ? "border-emerald-500/55 shadow-[0_0_16px_rgba(16,185,129,0.1)]"
          : isUnknown
          ? "border-[#1a2a22]"
          : "border-rose-500/55"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-widest text-emerald-400">
          Proxy Tier
        </span>
        <span
          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-semibold border ${
            isOnline
              ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
              : isUnknown
              ? "bg-zinc-800 text-zinc-300 border-zinc-700"
              : "bg-rose-500/10 text-rose-300 border-rose-500/30"
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              isOnline ? "bg-emerald-400 dot-pulse" : isUnknown ? "bg-zinc-400" : "bg-rose-400"
            }`}
          />
          {lbStatus}
        </span>
      </div>

      <div>
        <div className="h-9 w-9 rounded-lg bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center mb-3">
          <svg
            className={`w-5 h-5 text-emerald-400 ${
              flowPhase === "to_lb" ? "animate-spin" : ""
            }`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.75}
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
            />
          </svg>
        </div>
        <p className="text-sm font-semibold text-white">TCP Load Balancer</p>
        <p className="text-xs font-mono text-emerald-300 mt-0.5">127.0.0.1:9000</p>
        <p className="text-[11px] text-zinc-400 mt-1">
          Scheduler: <span className="text-zinc-200 font-medium">Round Robin</span>
        </p>
      </div>

      <div className="pt-2.5 border-t border-[#17241d]">
        <p className="text-[11px] font-mono text-zinc-400 truncate">
          {liveBatch?.isRunning && liveBatch.activeServer
            ? `Req #${liveBatch.activeSeq || liveBatch.currentIndex} → ${liveBatch.activeServer}`
            : liveBatch?.isRunning
            ? `Queue: ${liveBatch.waiting || 0} waiting`
            : "Health Probe: 2s TCP check"}
        </p>
      </div>
    </div>
  );
}

function BackendRow({
  server,
  lastRoutedServer,
  flowPhase,
  batchStats,
  apiDisconnected,
}) {
  const state = apiDisconnected
    ? "UNKNOWN"
    : server.health_state || server.status;
  const workload = apiDisconnected ? "Unknown" : server.workload_status || "Healthy";
  const isRouted =
    !apiDisconnected &&
    (state === "ONLINE" || state === "RECOVERING") &&
    lastRoutedServer === server.name;
  const isReceivingNow = isRouted && flowPhase === "to_server";
  const colors = statusStyle(state, workload, isRouted);

  const receivedCount = batchStats?.received ?? 0;
  const okCount = batchStats?.success ?? 0;
  const failCount = batchStats?.failed ?? 0;
  const recentNums = batchStats?.request_numbers?.slice(-4) || [];

  return (
    <div
      className={`h-[78px] flex flex-col justify-between rounded-lg border px-4 py-2.5 transition-all duration-200 ${colors.bg} ${colors.border}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${colors.dot}`} />
          <span className="text-sm font-semibold text-white truncate">
            {server.name}
          </span>
          <span className="text-[11px] font-mono text-zinc-400 shrink-0">
            :{server.port}
          </span>
          {isReceivingNow ? (
            <span className="px-1.5 py-0.5 rounded bg-emerald-500/25 text-emerald-200 border border-emerald-400/60 font-mono text-[10px] font-bold shrink-0">
              RECEIVING
            </span>
          ) : isRouted ? (
            <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-400/40 font-mono text-[10px] font-bold shrink-0">
              ROUTED
            </span>
          ) : null}
        </div>

        <span className={`text-[11px] font-mono font-semibold shrink-0 ${colors.text}`}>
          {state === "OFFLINE"
            ? "OFFLINE · SKIP"
            : workload === "High Load" || workload === "Overloaded"
            ? workload.toUpperCase()
            : state}
        </span>
      </div>

      {/* Live Batch Counts & Numbered Requests */}
      <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
        <div className="flex items-center gap-2 text-zinc-400 truncate">
          {batchStats ? (
            <>
              <span className="text-emerald-300 font-semibold">{receivedCount} rx</span>
              <span className="text-emerald-400">{okCount} ok</span>
              {failCount > 0 && <span className="text-rose-400">{failCount} err</span>}
            </>
          ) : (
            <span>Total: {apiDisconnected ? "—" : server.requests_handled ?? 0} reqs</span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {recentNums.length > 0 ? (
            recentNums.map((num) => (
              <span
                key={num}
                className="px-1.5 py-0.2 rounded bg-[#050807] border border-emerald-500/30 text-[10px] text-emerald-300"
              >
                #{num}
              </span>
            ))
          ) : (
            !apiDisconnected &&
            server.response_time_ms != null && (
              <span className="text-emerald-300 text-[10px]">
                {Number(server.response_time_ms).toFixed(2)} ms
              </span>
            )
          )}
        </div>
      </div>
    </div>
  );
}

function ArrowRight({
  label,
  active,
  isSendingToLb,
  activeSeq,
  packetKey,
  animDurationSec = 0.75,
}) {
  return (
    <div className="hidden lg:flex flex-col items-center justify-center gap-1">
      {label && (
        <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
          {label}
        </span>
      )}
      <svg
        viewBox="0 0 64 26"
        fill="none"
        className="w-full h-6 overflow-visible"
        aria-hidden="true"
        style={
          isSendingToLb
            ? { filter: "drop-shadow(0 0 6px rgba(16,185,129,0.85))" }
            : undefined
        }
      >
        <line
          x1="2"
          y1="13"
          x2="52"
          y2="13"
          stroke={active ? "#10b981" : "#3f3f46"}
          strokeWidth={isSendingToLb ? "2.75" : "2"}
          strokeLinecap="round"
        />
        {active && !isSendingToLb && (
          <line
            x1="2"
            y1="13"
            x2="52"
            y2="13"
            stroke="#a7f3d0"
            strokeWidth="2"
            strokeLinecap="round"
            className="route-flow"
          />
        )}
        {isSendingToLb && (
          <>
            <path
              key={`lb-beam-${packetKey}`}
              d="M 2 13 L 54 13"
              pathLength="100"
              stroke="#a7f3d0"
              strokeWidth="4"
              strokeLinecap="round"
              className="packet-beam-loop"
            />
            {activeSeq != null && (
              <g key={`lb-particle-${packetKey}`}>
                <animateMotion
                  dur={`${Math.max(0.2, animDurationSec * 0.65).toFixed(2)}s`}
                  repeatCount="indefinite"
                  path="M 2 13 L 54 13"
                />
                <circle r="10" fill="#10b981" stroke="#ecfdf5" strokeWidth="1.5" />
                <text
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="#050807"
                  fontSize="8"
                  fontWeight="700"
                  fontFamily="monospace"
                >
                  #{activeSeq}
                </text>
              </g>
            )}
          </>
        )}
        <polygon
          points="50,8 62,13 50,18"
          fill={active ? "#10b981" : "#3f3f46"}
        />
      </svg>
    </div>
  );
}

function ArrowDown({ label }) {
  return (
    <div className="lg:hidden flex flex-col items-center gap-1 py-1">
      {label && (
        <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
          {label}
        </span>
      )}
      <svg className="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
      </svg>
    </div>
  );
}

export default function NetworkArchitecture({
  health,
  servers,
  lastRoutedServer,
  liveBatch,
  apiDisconnected,
  animDurationSec = 0.75,
  compactHeader = false,
}) {
  const lbStatus = apiDisconnected
    ? "UNKNOWN"
    : health?.load_balancer?.status || "UNKNOWN";

  const fallbackServers = [
    { id: 1, name: "Server 1", ip: "127.0.0.1", port: 9001, status: "UNKNOWN", health_state: "UNKNOWN", workload_status: "Unavailable" },
    { id: 2, name: "Server 2", ip: "127.0.0.1", port: 9002, status: "UNKNOWN", health_state: "UNKNOWN", workload_status: "Unavailable" },
    { id: 3, name: "Server 3", ip: "127.0.0.1", port: 9003, status: "UNKNOWN", health_state: "UNKNOWN", workload_status: "Unavailable" },
  ];
  const serverList = servers && servers.length > 0 ? servers : fallbackServers;

  const flowPhase = liveBatch?.phase || "idle";
  const packetKey = liveBatch?.packetKey || 0;
  const activeSeq = liveBatch?.activeSeq ?? liveBatch?.currentIndex ?? null;
  const activeTarget =
    liveBatch?.isRunning && liveBatch?.activeServer
      ? liveBatch.activeServer
      : lastRoutedServer;

  return (
    <section id="topology" aria-label="Network Topology Visualization">
      {!compactHeader && (
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2.5 mb-1">
              <span className="h-4 w-1 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.7)] shrink-0" />
              <h2 className="text-base font-semibold tracking-tight text-white">
                Network Topology
              </h2>
            </div>
            <p className="text-xs text-zinc-400 pl-3.5">
              Client &rarr; TCP Load Balancer (:9000) &rarr; Backend Servers (:9001–9003)
            </p>
          </div>

          {!apiDisconnected && activeTarget && activeTarget !== "None" && (
            <div
              className={`inline-flex items-center gap-2 text-xs font-mono rounded-lg px-3 py-1.5 border shrink-0 transition-colors ${
                flowPhase === "to_server" || flowPhase === "to_lb"
                  ? "text-emerald-200 bg-emerald-500/20 border-emerald-400/60 shadow-[0_0_12px_rgba(16,185,129,0.2)]"
                  : "text-emerald-300 bg-emerald-500/10 border-emerald-500/30"
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-emerald-400 dot-pulse" />
              {flowPhase === "to_lb"
                ? `Client → LB (Req #${activeSeq || ""})`
                : flowPhase === "to_server"
                ? `Routing #${activeSeq || ""} → ${activeTarget}`
                : `Last routed → ${activeTarget}`}
            </div>
          )}
        </div>
      )}

      <div className="rounded-xl bg-[#0b110e] border border-[#1a2a22] p-5 sm:p-6 shadow-sm">
        {/* Desktop Topology */}
        <div className="hidden lg:grid lg:grid-cols-12 gap-3 items-center">
          <div className="col-span-3">
            <ClientNode flowPhase={flowPhase} liveBatch={liveBatch} />
          </div>

          <div className="col-span-1">
            <ArrowRight
              label="TCP"
              active={lbStatus === "ONLINE"}
              isSendingToLb={flowPhase === "to_lb"}
              activeSeq={activeSeq}
              packetKey={packetKey}
              animDurationSec={animDurationSec}
            />
          </div>

          <div className="col-span-3">
            <LoadBalancerNode
              lbStatus={lbStatus}
              flowPhase={flowPhase}
              liveBatch={liveBatch}
            />
          </div>

          <div className="col-span-1 flex items-center justify-center">
            <FanSVG
              serverStatuses={serverList.map((s) => ({
                name: s.name,
                state: apiDisconnected ? "UNKNOWN" : s.health_state || s.status,
                workload: apiDisconnected ? "Unknown" : s.workload_status || "Healthy",
              }))}
              lastRoutedServer={apiDisconnected ? null : activeTarget}
              flowPhase={flowPhase}
              activeSeq={activeSeq}
              packetKey={packetKey}
              animDurationSec={animDurationSec}
            />
          </div>

          <div className="col-span-4 space-y-3">
            {serverList.map((server) => (
              <BackendRow
                key={server.id}
                server={server}
                lastRoutedServer={activeTarget}
                flowPhase={flowPhase}
                batchStats={liveBatch?.serverStats?.[server.name]}
                apiDisconnected={apiDisconnected}
              />
            ))}
          </div>
        </div>

        {/* Mobile / Tablet Topology */}
        <div className="lg:hidden space-y-3">
          <ClientNode flowPhase={flowPhase} liveBatch={liveBatch} />
          <ArrowDown label="TCP Request" />
          <LoadBalancerNode
            lbStatus={lbStatus}
            flowPhase={flowPhase}
            liveBatch={liveBatch}
          />
          <ArrowDown label="Round Robin" />
          <div className="space-y-2.5">
            {serverList.map((server) => (
              <BackendRow
                key={server.id}
                server={server}
                lastRoutedServer={activeTarget}
                flowPhase={flowPhase}
                batchStats={liveBatch?.serverStats?.[server.name]}
                apiDisconnected={apiDisconnected}
              />
            ))}
          </div>
        </div>

        {/* Legend */}
        <div className="mt-5 pt-4 border-t border-[#17241d] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <p className="text-xs text-zinc-400 leading-relaxed max-w-3xl">
            TCP requests connect to{" "}
            <span className="font-mono text-emerald-300">127.0.0.1:9000</span>,
            where Round Robin routes across{" "}
            <span className="text-emerald-400 font-medium">Healthy</span>{" "}
            backends (<span className="font-mono text-zinc-200">9001–9003</span>)
            and skips <span className="text-rose-400 font-medium">Failed</span>{" "}
            nodes automatically.
          </p>

          <div className="flex flex-wrap items-center gap-4 text-[11px] shrink-0">
            <span className="flex items-center gap-1.5 text-zinc-400">
              <span className="h-0.5 w-5 rounded-full bg-emerald-400 inline-block" />
              Healthy / Routed
            </span>
            <span className="flex items-center gap-1.5 text-zinc-400">
              <span className="h-0.5 w-5 rounded-full bg-amber-400 inline-block" />
              High Load / Recovering
            </span>
            <span className="flex items-center gap-1.5 text-zinc-400">
              <span className="w-5 border-t-2 border-dashed border-rose-500/70 inline-block" />
              Offline (skipped)
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
