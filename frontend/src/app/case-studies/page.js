"use client";

import Link from "next/link";
import { CASE_STUDIES } from "../../lib/scenarios";

export default function CaseStudiesIndexPage() {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-base font-semibold text-white">
          Independent Case Study Workspaces
        </h2>
        <p className="text-xs text-zinc-400 mt-1">
          Select a scenario to open its dedicated presentation workspace with isolated controls and live TCP execution.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {CASE_STUDIES.map((sc) => (
          <Link
            key={sc.slug}
            href={sc.path}
            className="group rounded-xl bg-[#0b110e] border border-[#1a2a22] hover:border-emerald-500/50 p-5 flex flex-col justify-between transition-all"
          >
            <div>
              <span className="inline-block text-[10px] font-mono uppercase tracking-widest text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 rounded">
                Scenario {sc.id}
              </span>
              <h3 className="text-sm font-semibold text-white mt-3 group-hover:text-emerald-300 transition-colors">
                {sc.shortTitle}
              </h3>
              <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">
                {sc.summary}
              </p>
            </div>

            <div className="mt-5 pt-3 border-t border-[#17241d] flex items-center justify-between text-xs font-semibold text-emerald-400 group-hover:text-emerald-300">
              <span>Open Scenario {sc.id}</span>
              <span>&rarr;</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
