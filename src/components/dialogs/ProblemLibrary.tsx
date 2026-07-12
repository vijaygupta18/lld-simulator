"use client";

import { ModalShell } from "./ModalShell";
import { PROBLEMS } from "@/data/problems";
import { deent } from "@/lib/parse";
import { useDiagram } from "@/store/diagramStore";
import type { Problem } from "@/types/model";

const DIFF: Record<string, string> = {
  Easy: "bg-emerald-600",
  Medium: "bg-amber-600",
  Hard: "bg-red-600",
};

export function ProblemLibrary({ open, onClose }: { open: boolean; onClose: () => void }) {
  const loadProblem = useDiagram((s) => s.loadProblem);
  const startPractice = useDiagram((s) => s.startPractice);

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="LLD Problem Library"
      subtitle="Pick a classic low-level-design problem, load its verified solution, or practice and get scored."
      width="max-w-5xl"
    >
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
        {PROBLEMS.map((p) => (
          <Card
            key={p.id}
            p={p}
            onLoad={() => {
              loadProblem(p);
              onClose();
            }}
            onPractice={() => {
              startPractice(p);
              onClose();
            }}
          />
        ))}
      </div>
    </ModalShell>
  );
}

function Card({ p, onLoad, onPractice }: { p: Problem; onLoad: () => void; onPractice: () => void }) {
  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[15px] font-bold tracking-tight text-zinc-100">{deent(p.title)}</h3>
        <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white ${DIFF[p.diff]}`}>{p.diff}</span>
      </div>
      <div className="text-[11.5px] font-semibold text-cyan-400">{deent(p.patterns)}</div>
      <p className="text-[12.5px] leading-snug text-zinc-300">{deent(p.statement)}</p>
      <ul className="flex flex-col gap-0.5 pl-1 text-[11.5px] leading-snug text-zinc-500">
        {p.reqs.map((r, i) => (
          <li key={i}>• {deent(r)}</li>
        ))}
      </ul>
      <div className="font-mono text-[11px] text-zinc-500">
        {p.classes.length} classes · {p.rels.length} relationships
      </div>
      <div className="mt-1 flex gap-2">
        <button onClick={onPractice} className="h-9 rounded-lg border border-zinc-700 bg-zinc-900 px-4 text-[13px] font-semibold text-zinc-200 hover:bg-zinc-800">
          Practice
        </button>
        <button onClick={onLoad} className="h-9 flex-1 rounded-lg bg-cyan-600 text-[13px] font-semibold text-white hover:bg-cyan-500">
          Load solution →
        </button>
      </div>
    </div>
  );
}
