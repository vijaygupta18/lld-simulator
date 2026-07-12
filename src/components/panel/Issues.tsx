"use client";

import { CheckCircle2 } from "lucide-react";
import { useDiagram } from "@/store/diagramStore";
import type { Issue } from "@/types/model";

export function Issues({ issues }: { issues: Issue[] }) {
  const select = useDiagram((s) => s.select);

  if (issues.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 px-6 py-16 text-center">
        <CheckCircle2 className="size-10 text-emerald-500" />
        <div className="text-sm font-semibold text-emerald-400">No problems</div>
        <div className="text-[12.5px] text-zinc-500">Your diagram is valid and ready to generate.</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5 p-2.5">
      {issues.map((i, idx) => (
        <button
          key={idx}
          onClick={() => i.classId && select({ kind: "class", id: i.classId })}
          className="flex items-start gap-2.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-left transition hover:border-zinc-700"
        >
          <span className={`mt-1 size-2 shrink-0 rounded-full ${i.severity === "error" ? "bg-red-500" : "bg-amber-500"}`} />
          <span className="text-[12.5px] leading-snug text-zinc-300">
            <span className="font-mono font-semibold text-zinc-100">{i.where}</span> — {i.msg}
          </span>
        </button>
      ))}
    </div>
  );
}
