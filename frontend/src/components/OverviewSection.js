"use client";

function StatIcon({ type }) {
  const cls = "w-4 h-4";
  switch (type) {
    case "total":
      return (
        <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.75}
            d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
          />
        </svg>
      );
    case "success":
      return (
        <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.75}
            d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      );
    case "failed":
      return (
        <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.75}
            d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      );
    case "servers":
      return (
        <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.75}
            d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2"
          />
        </svg>
      );
    default:
      return (
        <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.75}
            d="M13 10V3L4 14h7v7l9-11h-7z"
          />
        </svg>
      );
  }
}

export default function OverviewSection({
  stats,
  health,
  apiDisconnected,
  isLoading,
}) {
  const showDash = isLoading || apiDisconnected;
  const total = stats?.total_requests ?? 0;
  const successful = stats?.successful_requests ?? 0;
  const failed = stats?.failed_requests ?? 0;
  const successRate = stats?.success_rate ?? 0;

  const activeServersValue =
    showDash || !health
      ? "—"
      : `${health.online_servers} / ${health.total_servers}`;

  const lbStatus =
    showDash || !health?.load_balancer
      ? "UNKNOWN"
      : health.load_balancer.status;

  const lbOnline = lbStatus === "ONLINE";

  const cards = [
    {
      icon: "total",
      label: "Total Requests",
      value: showDash || !stats ? "—" : total.toLocaleString(),
      sub: "Logged in SQLite",
      valueColor: "text-white",
      accentBorder: "border-l-blue-500/60",
      iconWrap: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    },
    {
      icon: "success",
      label: "Successful Requests",
      value: showDash || !stats ? "—" : successful.toLocaleString(),
      sub:
        showDash || !stats
          ? "Awaiting API"
          : `${successRate.toFixed(1)}% success rate`,
      valueColor: "text-emerald-400",
      accentBorder: "border-l-emerald-500/60",
      iconWrap: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    },
    {
      icon: "failed",
      label: "Failed Requests",
      value: showDash || !stats ? "—" : failed.toLocaleString(),
      sub: "503 / backend offline",
      valueColor: "text-rose-400",
      accentBorder: "border-l-rose-500/60",
      iconWrap: "bg-rose-500/10 text-rose-400 border-rose-500/20",
    },
    {
      icon: "servers",
      label: "Active Servers",
      value: activeServersValue,
      sub: "Healthy nodes (9001–9003)",
      valueColor: "text-sky-400",
      accentBorder: "border-l-sky-500/60",
      iconWrap: "bg-sky-500/10 text-sky-400 border-sky-500/20",
    },
  ];

  return (
    <section id="overview" aria-label="Overview">
      <div className="mb-5">
        <div className="flex items-center gap-2.5 mb-1">
          <span className="h-4 w-1 rounded-full bg-sky-500 shrink-0" />
          <h2 className="text-base font-semibold tracking-tight text-white">
            Overview
          </h2>
        </div>
        <p className="text-xs text-slate-400 pl-3.5">
          Live traffic totals, backend pool availability, and TCP Load Balancer state
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {cards.map((card) => (
          <div
            key={card.label}
            className={`rounded-xl bg-[#0c162b] border border-[#1b2b48] border-l-2 ${card.accentBorder} p-4 shadow-sm hover:border-[#273d66] transition-colors`}
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {card.label}
              </p>
              <span
                className={`h-7 w-7 rounded-md border flex items-center justify-center shrink-0 ${card.iconWrap}`}
              >
                <StatIcon type={card.icon} />
              </span>
            </div>
            <p
              className={`text-2xl font-bold font-mono tabular-nums tracking-tight ${card.valueColor}`}
            >
              {card.value}
            </p>
            <p className="text-[11px] text-slate-500 mt-1.5">{card.sub}</p>
          </div>
        ))}

        {/* Load Balancer Status Card */}
        <div
          className={`rounded-xl bg-[#0c162b] border border-[#1b2b48] border-l-2 ${
            lbOnline
              ? "border-l-emerald-500/60"
              : lbStatus === "UNKNOWN"
              ? "border-l-slate-500/40"
              : "border-l-rose-500/60"
          } p-4 shadow-sm hover:border-[#273d66] transition-colors`}
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Load Balancer
            </p>
            <span className="h-7 w-7 rounded-md border bg-blue-500/10 text-blue-400 border-blue-500/20 flex items-center justify-center shrink-0">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.75}
                  d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.14 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0"
                />
              </svg>
            </span>
          </div>

          <div className="flex items-center gap-2 mt-0.5">
            <span
              className={`h-2.5 w-2.5 rounded-full shrink-0 ${
                lbOnline
                  ? "bg-emerald-400 dot-pulse"
                  : lbStatus === "UNKNOWN"
                  ? "bg-slate-400"
                  : "bg-rose-400"
              }`}
            />
            <span
              className={`text-xl font-bold font-mono tracking-tight ${
                lbOnline
                  ? "text-emerald-400"
                  : lbStatus === "UNKNOWN"
                  ? "text-slate-300"
                  : "text-rose-400"
              }`}
            >
              {lbStatus}
            </span>
          </div>

          <p className="text-[11px] text-slate-500 mt-2 font-mono">
            {health?.load_balancer
              ? `${health.load_balancer.host}:${health.load_balancer.port}`
              : "127.0.0.1:9000"}{" "}
            &middot; Round Robin
          </p>
        </div>
      </div>
    </section>
  );
}
