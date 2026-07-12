"use client";

import { useState } from "react";
import { useDiagram, useActive } from "@/store/diagramStore";

export function PracticeBar() {
  const practice = useActive((t) => t.practice);
  const exit = useDiagram((s) => s.exitPractice);
  const reveal = useDiagram((s) => s.revealReference);
  const [briefOpen, setBriefOpen] = useState(false);

  if (!practice) return null;

  return (
    <>
      <div className="absolute left-1/2 top-3 z-10 flex max-w-[90%] -translate-x-1/2 items-center gap-3 rounded-xl border border-cyan-600 bg-zinc-950/90 px-3 py-2 shadow-lg backdrop-blur">
        <span className="rounded-md bg-cyan-600 px-2 py-1 text-[9px] font-extrabold uppercase tracking-wider text-white">Practice</span>
        <div className="min-w-0">
          <div className="truncate text-[12.5px] font-bold text-zinc-100">{practice.title}</div>
          <div className="truncate text-[11px] text-zinc-500">Model the classes & relationships, then score it</div>
        </div>
        <button onClick={() => setBriefOpen(true)} className="h-7 shrink-0 rounded-md border border-zinc-700 bg-zinc-900 px-2.5 text-[12px] font-medium text-zinc-200 hover:bg-zinc-800">
          Brief
        </button>
        <button onClick={reveal} title="Open the reference solution in a new tab" className="h-7 shrink-0 rounded-md border border-cyan-700 bg-cyan-600/15 px-2.5 text-[12px] font-semibold text-cyan-300 hover:bg-cyan-600/25">
          Reveal reference
        </button>
        <button onClick={exit} className="h-7 shrink-0 rounded-md border border-zinc-700 bg-zinc-900 px-2.5 text-[12px] font-medium text-zinc-200 hover:bg-zinc-800">
          Exit
        </button>
      </div>

      {briefOpen && (
        <div className="absolute inset-0 z-20 flex items-start justify-center bg-black/50 p-6" onMouseDown={(e) => e.target === e.currentTarget && setBriefOpen(false)}>
          <div className="mt-10 w-full max-w-lg rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl">
            <h3 className="text-[16px] font-bold text-zinc-100">{practice.title}</h3>
            <p className="mt-2 text-[13.5px] leading-relaxed text-zinc-300">{practice.statement}</p>
            <h4 className="mt-4 mb-2 text-[11px] font-bold uppercase tracking-wide text-zinc-500">Requirements</h4>
            <div className="flex flex-col gap-1.5">
              {practice.reqs.map((r, i) => (
                <div key={i} className="flex items-start gap-2.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-[12.5px] text-zinc-300">
                  <span className="mt-1 size-2 shrink-0 rounded-full bg-cyan-500" />
                  <span>{r}</span>
                </div>
              ))}
            </div>
            <button onClick={() => setBriefOpen(false)} className="mt-4 h-9 w-full rounded-lg bg-cyan-600 text-[13px] font-semibold text-white hover:bg-cyan-500">
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
