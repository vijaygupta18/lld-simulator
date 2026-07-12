"use client";

import { useMemo } from "react";
import { ModalShell } from "./ModalShell";
import { useDiagram, useActive } from "@/store/diagramStore";
import { scoreSolution } from "@/scoring/scorer";

export function ScoreReport({ open, onClose }: { open: boolean; onClose: () => void }) {
  const classes = useActive((t) => t.classes);
  const rels = useActive((t) => t.rels);
  const pkg = useActive((t) => t.pkg);
  const practice = useActive((t) => t.practice);
  const reveal = useDiagram((s) => s.revealReference);

  const result = useMemo(() => {
    if (!open || !practice) return null;
    return scoreSolution({ classes, rels, pkg }, practice.ref);
  }, [open, practice, classes, rels, pkg]);

  if (!practice || !result) return null;

  const grade =
    result.total >= 90 ? "Excellent — interview-ready" : result.total >= 75 ? "Strong solution" : result.total >= 55 ? "Getting there" : result.total >= 30 ? "Needs work" : "Just getting started";
  const col = result.total >= 75 ? "#52c793" : result.total >= 50 ? "#e3a94e" : "#f0616b";
  const circ = 2 * Math.PI * 54;
  const off = circ * (1 - result.total / 100);

  return (
    <ModalShell open={open} onClose={onClose} title="Solution Score" subtitle={practice.title} width="max-w-xl">
      <div className="flex flex-col items-center pb-3 text-center">
        <div className="relative size-[132px]">
          <svg viewBox="0 0 120 120" className="size-[132px]">
            <circle cx="60" cy="60" r="54" fill="none" stroke="var(--z-800)" strokeWidth="10" />
            <circle cx="60" cy="60" r="54" fill="none" stroke={col} strokeWidth="10" strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={off} transform="rotate(-90 60 60)" />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <div className="text-[34px] font-extrabold tabular-nums" style={{ color: col }}>{result.total}</div>
            <div className="text-[11px] font-semibold text-zinc-500">out of 100</div>
          </div>
        </div>
        <div className="mt-1 text-[15px] font-bold text-zinc-100">{grade}</div>
        <div className="text-[12.5px] text-zinc-500">
          vs. reference: {practice.pcount} classes, {practice.rcount} relationships
        </div>
      </div>

      <div className="flex flex-col gap-3 py-2">
        {result.cats.map((c) => (
          <div key={c.name} className="flex flex-col gap-1.5">
            <div className="flex justify-between text-[12.5px]">
              <span className="font-semibold text-zinc-200">{c.name}</span>
              <span className="tabular-nums text-zinc-500">{c.val}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full border border-zinc-800 bg-zinc-900">
              <span className="block h-full rounded-full bg-cyan-500" style={{ width: `${Math.round(c.pct * 100)}%` }} />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-1 flex flex-col gap-1.5">
        <h4 className="text-[11px] font-bold uppercase tracking-wide text-zinc-500">What to improve</h4>
        {result.missingClasses.length === 0 && result.wrongKind.length === 0 && result.missingRels.length === 0 ? (
          <Feedback tone="ok">Every reference class and relationship is present. Excellent work!</Feedback>
        ) : (
          <>
            {result.missingClasses.map((n) => (
              <Feedback key={"mc" + n} tone="miss">
                Missing class <code className="font-mono text-zinc-200">{n}</code>
              </Feedback>
            ))}
            {result.wrongKind.map((w) => (
              <Feedback key={"wk" + w.name} tone="warn">
                <code className="font-mono text-zinc-200">{w.name}</code> should be a <b>{w.exp}</b>, you made it a {w.got}
              </Feedback>
            ))}
            {result.missingRels.map((r, i) => (
              <Feedback key={"mr" + i} tone="miss">
                Missing <b>{r.type}</b>: <code className="font-mono text-zinc-200">{r.from}</code> → <code className="font-mono text-zinc-200">{r.to}</code>
              </Feedback>
            ))}
          </>
        )}
      </div>

      <div className="mt-4 flex gap-2">
        <button
          onClick={() => {
            reveal();
            onClose();
          }}
          className="h-9 flex-1 rounded-lg border border-zinc-700 bg-zinc-900 text-[13px] font-semibold text-zinc-200 hover:bg-zinc-800"
        >
          Reveal reference
        </button>
        <button onClick={onClose} className="h-9 flex-1 rounded-lg bg-cyan-600 text-[13px] font-semibold text-white hover:bg-cyan-500">
          Keep practicing
        </button>
      </div>
    </ModalShell>
  );
}

function Feedback({ tone, children }: { tone: "ok" | "miss" | "warn"; children: React.ReactNode }) {
  const dot = tone === "ok" ? "bg-emerald-500" : tone === "warn" ? "bg-amber-500" : "bg-red-500";
  return (
    <div className="flex items-start gap-2.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-[12.5px] leading-snug text-zinc-300">
      <span className={`mt-1 size-2 shrink-0 rounded-full ${dot}`} />
      <span>{children}</span>
    </div>
  );
}
