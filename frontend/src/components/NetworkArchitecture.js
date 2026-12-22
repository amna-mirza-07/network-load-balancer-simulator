"use client";

/* ─────────────────────────────────────────────────────────────────────────
   NetworkArchitecture
   Live Layer 4 TCP proxy topology:
     TCP Client  →  Load Balancer (127.0.0.1:9000)  →  Server 1 (9001)
                                                      →  Server 2 (9002)
                                                      →  Server 3 (9003)

   All 3 backend rows are exactly 64px tall with 12px gaps (total 216px),
   aligning pixel-for-pixel with the SVG fan-out targets at y = 32, 108, 184.
───────────────────────────────────────────────────────────────────────── */

function statusStyle(status, isRouted) {
  if (status === "OFFLINE") {
    return {
      text: "text-rose-400",
      dot: "bg-rose-400",
      border: "border-rose-500/35",
      bg: "bg-rose-500/[0.06]",
    };
  }
  if (status === "ONLINE" && isRouted) {
    return {
      text: "text-sky-300",
      dot: "bg-sky-400 dot-pulse",
      border: "border-sky-400/70",
      bg: "bg-sky-500/10",
    };
  }
  if (status === "ONLINE") {
    return {
      text: "text-emerald-400",
      dot: "bg-emerald-400 dot-pulse",
      border: "border-emerald-500/30",
      bg: "bg-emerald-500/[0.06]",
    };
  }
  return {
    text: "text-slate-400",
    dot: "bg-slate-500",
    border: "border-[#1b2b48]",
    bg: "bg-[#091224]",
  };
}

function FanSVG({ serverStatuses, lastRoutedServer }) {
  const targetY = [32, 108, 184];

  return (
    <svg
      viewBox="0 0 120 216"
      fill="none"
      className="hidden lg:block w-full h-[216px]"
      aria-hidden="true"
    >
      {serverStatuses.map((s, idx) => {
        const y = targetY[idx] ?? 108;
        const isRouted = s.status === "ONLINE" && lastRoutedServer === s.name;
        const isOffline = s.status === "OFFLINE";

        const stroke = isOffline
          ? "#f43f5e"
          : isRouted
          ? "#38bdf8"
          : s.status === "ONLINE"
          ? "#10b981"
          : "#334155";

        const strokeWidth = isRouted ? 2.5 : 1.75;
        const opacity = isOffline ? 0.45 : isRouted ? 1 : 0.65;

        return (
          <g key={s.name} opacity={opacity}>
            <path
              d={`M 0 108 C 48 108, 62 ${y}, 109 ${y}`}
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeDasharray={isOffline ? "5 4" : undefined}
              strokeLinecap="round"
            />
            {isRouted && (
              <path
                d={`M 0 108 C 48 108, 62 ${y}, 109 ${y}`}
                stroke="#bae6fd"
                strokeWidth={2}
                strokeLinecap="round"
                className="route-flow"
              />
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

function ClientNode() {
  return (
    <div className="rounded-xl bg-[#091224] border border-[#1b2b48] p-4 h-[216px] flex flex-col justify-between">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
          Node 1 &middot; Source
        </span>
        <span className="text-[10px] font-mono text-sky-400 bg-sky-500/10 border border-sky-500/25 px-2 py-0.5 rounded">
          TCP Client
        </span>
      </div>

      <div>
        <div className="h-9 w-9 rounded-lg bg-[#0c162b] border border-[#1b2b48] flex items-center justify-center mb-3">
          <svg
            className="w-5 h-5 text-sky-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.75}
              d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
            />
          </svg>
        </div>
        <p className="text-sm font-semibold text-white">Client Application</p>
        <p className="text-xs text-slate-400 mt-1 leading-relaxed">
          Web Simulator or CLI{" "}
          <span className="font-mono text-slate-300">client.py</span>
        </p>
      </div>

      <div className="pt-2.5 border-t border-[#1a2944]">
        <p className="text-[11px] font-mono text-slate-400">
          Target &rarr; <span className="text-slate-200">127.0.0.1:9000</span>
        </p>
      </div>
    </div>
  );
}

function LoadBalancerNode({ lbStatus }) {
  const isOnline = lbStatus === "ONLINE";
  const isUnknown = lbStatus === "UNKNOWN";

  return (
    <div
      className={`rounded-xl bg-[#09152c] p-4 h-[216px] flex flex-col justify-between border-2 transition-colors ${
        isOnline
          ? "border-blue-500/60"
          : isUnknown
          ? "border-[#1b2b48]"
          : "border-rose-500/50"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-widest text-sky-400">
          Node 2 &middot; Proxy
        </span>
        <span
          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-semibold border ${
            isOnline
              ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/25"
              : isUnknown
              ? "bg-slate-700/20 text-slate-300 border-slate-600/25"
              : "bg-rose-500/10 text-rose-300 border-rose-500/25"
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              isOnline
                ? "bg-emerald-400 dot-pulse"
                : isUnknown
                ? "bg-slate-400"
                : "bg-rose-400"
            }`}
          />
          {lbStatus}
        </span>
      </div>

      <div>
        <div className="h-9 w-9 rounded-lg bg-blue-600/15 border border-blue-500/35 flex items-center justify-center mb-3">
          <svg
            className="w-5 h-5 text-blue-400"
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
        <p className="text-xs font-mono text-sky-300 mt-0.5">127.0.0.1:9000</p>
        <p className="text-[11px] text-slate-400 mt-1">
          Policy: <span className="text-slate-200 font-medium">Round Robin</span>
        </p>
      </div>

      <div className="pt-2.5 border-t border-[#1a2944]">
        <p className="text-[11px] font-mono text-slate-400">
          Health Probe: <span className="text-slate-200">2s interval</span>
        </p>
      </div>
    </div>
  );
}

function BackendRow({ server, lastRoutedServer, apiDisconnected }) {
  const status = apiDisconnected ? "UNKNOWN" : server.status;
  const isRouted =
    !apiDisconnected && status === "ONLINE" && lastRoutedServer === server.name;
  const colors = statusStyle(status, isRouted);

  return (
    <div
      className={`h-[64px] flex items-center justify-between rounded-lg border px-4 transition-colors duration-200 ${colors.bg} ${colors.border}`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${colors.dot}`} />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-white truncate">
              Backend {server.name}
            </span>
            {isRouted && (
              <span className="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-400/40 font-mono text-[10px] font-bold shrink-0">
                ROUTED
              </span>
            )}
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            {server.ip || "127.0.0.1"}:{server.port}
          </span>
        </div>
      </div>

      <span className={`text-xs font-mono font-semibold shrink-0 ${colors.text}`}>
        {status}
      </span>
    </div>
  );
}

function ArrowRight({ label, active }) {
  return (
    <div className="hidden lg:flex flex-col items-center justify-center gap-1">
      {label && (
        <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
          {label}
        </span>
      )}
      <svg viewBox="0 0 64 20" fill="none" className="w-full h-5" aria-hidden="true">
        <line
          x1="2"
          y1="10"
          x2="52"
          y2="10"
          stroke={active ? "#38bdf8" : "#475569"}
          strokeWidth="2"
          strokeLinecap="round"
        />
        {active && (
          <line
            x1="2"
            y1="10"
            x2="52"
            y2="10"
            stroke="#bae6fd"
            strokeWidth="2"
            strokeLinecap="round"
            className="route-flow"
          />
        )}
        <polygon
          points="50,5 62,10 50,15"
          fill={active ? "#38bdf8" : "#475569"}
        />
      </svg>
    </div>
  );
}

function ArrowDown({ label }) {
  return (
    <div className="lg:hidden flex flex-col items-center gap-1 py-1">
      {label && (
        <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
          {label}
        </span>
      )}
      <svg
        className="w-5 h-5 text-sky-400"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M19 14l-7 7m0 0l-7-7m7 7V3"
        />
      </svg>
    </div>
  );
}

export default function NetworkArchitecture({
  health,
  servers,
  lastRoutedServer,
  apiDisconnected,
}) {
  const lbStatus = apiDisconnected
    ? "UNKNOWN"
    : health?.load_balancer?.status || "UNKNOWN";

  const fallbackServers = [
    { id: 1, name: "Server 1", ip: "127.0.0.1", port: 9001, status: "UNKNOWN" },
    { id: 2, name: "Server 2", ip: "127.0.0.1", port: 9002, status: "UNKNOWN" },
    { id: 3, name: "Server 3", ip: "127.0.0.1", port: 9003, status: "UNKNOWN" },
  ];
  const serverList = servers && servers.length > 0 ? servers : fallbackServers;

  return (
    <section id="architecture" aria-label="Network Architecture">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-5">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <span className="h-4 w-1 rounded-full bg-sky-500 shrink-0" />
            <h2 className="text-base font-semibold tracking-tight text-white">
              Network Architecture
            </h2>
          </div>
          <p className="text-xs text-slate-400 pl-3.5">
            Layer 4 TCP proxy topology — live backend health and highlighted Round Robin route
          </p>
        </div>

        {!apiDisconnected && lastRoutedServer && lastRoutedServer !== "None" && (
          <div className="inline-flex items-center gap-2 text-xs font-mono text-sky-300 bg-sky-500/10 border border-sky-500/30 rounded-lg px-3 py-1.5 shrink-0">
            <span className="h-2 w-2 rounded-full bg-sky-400 dot-pulse" />
            Last routed &rarr; {lastRoutedServer}
          </div>
        )}
      </div>

      <div className="rounded-xl bg-[#0c162b] border border-[#1b2b48] p-5 sm:p-6 shadow-sm">
        {/* Desktop Topology */}
        <div className="hidden lg:grid lg:grid-cols-12 gap-3 items-center">
          <div className="col-span-3">
            <ClientNode />
          </div>

          <div className="col-span-1">
            <ArrowRight label="TCP" active={lbStatus === "ONLINE"} />
          </div>

          <div className="col-span-3">
            <LoadBalancerNode lbStatus={lbStatus} />
          </div>

          <div className="col-span-1 flex items-center justify-center">
            <FanSVG
              serverStatuses={serverList.map((s) => ({
                name: s.name,
                status: apiDisconnected ? "UNKNOWN" : s.status,
              }))}
              lastRoutedServer={apiDisconnected ? null : lastRoutedServer}
            />
          </div>

          <div className="col-span-4 space-y-3">
            {serverList.map((server) => (
              <BackendRow
                key={server.id}
                server={server}
                lastRoutedServer={lastRoutedServer}
                apiDisconnected={apiDisconnected}
              />
            ))}
          </div>
        </div>

        {/* Mobile / Tablet Topology */}
        <div className="lg:hidden space-y-3">
          <ClientNode />
          <ArrowDown label="TCP Request" />
          <LoadBalancerNode lbStatus={lbStatus} />
          <ArrowDown label="Round Robin" />
          <div className="space-y-2.5">
            {serverList.map((server) => (
              <BackendRow
                key={server.id}
                server={server}
                lastRoutedServer={lastRoutedServer}
                apiDisconnected={apiDisconnected}
              />
            ))}
          </div>
        </div>

        {/* Explanation & Legend */}
        <div className="mt-5 pt-4 border-t border-[#1a2944] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <p className="text-xs text-slate-400 leading-relaxed max-w-3xl">
            Clients connect to{" "}
            <span className="font-mono text-slate-200">127.0.0.1:9000</span>. The
            Load Balancer forwards each request via{" "}
            <span className="text-sky-300 font-medium">Round Robin</span> to the
            next <span className="text-emerald-400 font-medium">ONLINE</span>{" "}
            backend (<span className="font-mono text-slate-200">9001–9003</span>)
            and skips <span className="text-rose-400 font-medium">OFFLINE</span>{" "}
            nodes automatically.
          </p>

          <div className="flex flex-wrap items-center gap-4 text-[11px] shrink-0">
            <span className="flex items-center gap-1.5 text-slate-400">
              <span className="h-0.5 w-5 rounded-full bg-sky-400 inline-block" />
              Active route
            </span>
            <span className="flex items-center gap-1.5 text-slate-400">
              <span className="h-0.5 w-5 rounded-full bg-emerald-400/70 inline-block" />
              Online path
            </span>
            <span className="flex items-center gap-1.5 text-slate-400">
              <span className="w-5 border-t-2 border-dashed border-rose-500/60 inline-block" />
              Offline (skipped)
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
