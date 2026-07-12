"use client";

import { Boxes, Coffee, FolderOpen, Sparkles, Trash2, Trophy } from "lucide-react";
import { useDiagram } from "@/store/diagramStore";
import { PROBLEMS } from "@/data/problems";

export function TopBar({ onOpenProblems, onScore }: { onOpenProblems: () => void; onScore: () => void }) {
  const loadProblem = useDiagram((s) => s.loadProblem);
  const clear = useDiagram((s) => s.clear);
  const practice = useDiagram((s) => s.practice);

  return (
    <header className="flex flex-wrap items-center gap-3 border-b border-zinc-800 bg-zinc-950/80 px-4 py-2.5 backdrop-blur">
      <div className="flex items-center gap-2.5">
        <div className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-cyan-400 to-cyan-700 shadow-lg shadow-cyan-500/25">
          <Boxes className="size-[18px] text-white" />
        </div>
        <div className="leading-none">
          <div className="text-[15px] font-bold tracking-tight text-zinc-100">ClassForge</div>
          <div className="text-[9.5px] font-semibold uppercase tracking-[0.13em] text-zinc-500">LLD Studio</div>
        </div>
      </div>

      <div className="mx-1 h-6 w-px bg-zinc-800" />

      <button
        onClick={onOpenProblems}
        className="inline-flex h-8 items-center gap-2 rounded-lg bg-cyan-600 px-3 text-[13px] font-semibold text-white transition hover:bg-cyan-500"
      >
        <FolderOpen className="size-4" /> LLD Problems
      </button>

      <button
        onClick={() => loadProblem(PROBLEMS[0])}
        className="inline-flex h-8 items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-3 text-[13px] font-medium text-zinc-200 transition hover:bg-zinc-800"
      >
        <Sparkles className="size-4" /> Sample
      </button>

      <button
        onClick={() => clear()}
        className="inline-flex h-8 items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-3 text-[13px] font-medium text-zinc-200 transition hover:bg-zinc-800"
      >
        <Trash2 className="size-4" /> Clear
      </button>

      <div className="flex-1" />

      {practice ? (
        <button
          onClick={onScore}
          className="inline-flex h-8 items-center gap-2 rounded-lg border border-cyan-600 bg-cyan-600/15 px-3 text-[13px] font-semibold text-cyan-300 transition hover:bg-cyan-600/25"
        >
          <Trophy className="size-4" /> Score my solution
        </button>
      ) : null}

      <a
        href="https://www.buymeacoffee.com/techvijayforyou"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex h-8 items-center gap-2 rounded-lg bg-gradient-to-b from-amber-300 to-amber-500 px-3 text-[13px] font-bold text-amber-950 shadow-md shadow-amber-500/30 transition hover:brightness-105"
      >
        <Coffee className="size-4" /> Buy me a coffee
      </a>
    </header>
  );
}
