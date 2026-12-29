"use client";

import { SPEED_PRESETS, useSimulator } from "../context/SimulatorContext";

export default function SpeedPauseControls({ onReset }) {
  const { speed, setSpeed, isPaused, togglePause, liveBatch, demoBusy } =
    useSimulator();

  const isRunning = Boolean(liveBatch?.isRunning) || demoBusy;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex items-center rounded-lg bg-[#050807] border border-[#1a2a22] p-0.5 text-xs">
        <span className="px-2 text-[11px] text-zinc-500">Speed</span>
        {Object.values(SPEED_PRESETS).map((preset) => {
          const active = speed === preset.key;
          return (
            <button
              key={preset.key}
              type="button"
              onClick={() => setSpeed(preset.key)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                active
                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/35"
                  : "text-zinc-400 hover:text-zinc-200 border border-transparent"
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={togglePause}
        disabled={!isRunning && !isPaused}
        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
          isPaused
            ? "bg-amber-500/15 text-amber-300 border-amber-500/40 hover:bg-amber-500/25"
            : "bg-[#0b110e] text-zinc-300 border-[#1a2a22] hover:border-emerald-500/40 disabled:opacity-40 disabled:cursor-not-allowed"
        }`}
      >
        {isPaused ? "Resume" : "Pause"}
      </button>

      {onReset && (
        <button
          type="button"
          onClick={onReset}
          className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#050807] hover:bg-[#111a15] text-zinc-300 border border-[#1f3028] transition-colors"
        >
          Reset Scenario
        </button>
      )}
    </div>
  );
}
