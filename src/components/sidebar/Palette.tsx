"use client";

import { useDiagram } from "@/store/diagramStore";
import type { Stereotype, RelType } from "@/types/model";

const KINDS: { kind: Stereotype; label: string; dot: string }[] = [
  { kind: "class", label: "Class", dot: "bg-zinc-400" },
  { kind: "abstract", label: "Abstract", dot: "bg-amber-400" },
  { kind: "interface", label: "Interface", dot: "bg-cyan-400" },
  { kind: "enum", label: "Enum", dot: "bg-teal-400" },
  { kind: "record", label: "Record", dot: "bg-emerald-400" },
];

const RELS: { type: RelType; label: string; glyph: string }[] = [
  { type: "inheritance", label: "Inherit", glyph: "▷" },
  { type: "realization", label: "Realize", glyph: "▷" },
  { type: "composition", label: "Compose", glyph: "◆" },
  { type: "aggregation", label: "Aggregate", glyph: "◇" },
  { type: "association", label: "Associate", glyph: "→" },
  { type: "dependency", label: "Depend", glyph: "⇢" },
];

export function Palette() {
  const addClass = useDiagram((s) => s.addClass);
  const addSticky = useDiagram((s) => s.addSticky);
  const relTool = useDiagram((s) => s.relTool);
  const setRelTool = useDiagram((s) => s.setRelTool);

  return (
    <aside className="flex w-[212px] shrink-0 flex-col gap-5 overflow-y-auto border-r border-zinc-800 bg-zinc-950 p-3">
      <div className="flex flex-col gap-2">
        <div className="text-[10px] font-bold uppercase tracking-[0.09em] text-zinc-500">Add class · drag onto canvas</div>
        {KINDS.map((k) => (
          <button
            key={k.kind}
            draggable
            onDragStart={(e) => e.dataTransfer.setData("application/lld-kind", k.kind)}
            onClick={() => addClass(k.kind, 160, 120)}
            className="flex h-9 cursor-grab items-center gap-2.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 text-[13px] font-semibold text-zinc-200 transition hover:border-cyan-500 active:cursor-grabbing"
          >
            <span className={`size-2.5 rounded-[3px] ${k.dot}`} />
            {k.label}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-2">
        <div className="text-[10px] font-bold uppercase tracking-[0.09em] text-zinc-500">Relationship · drag node → node</div>
        {RELS.map((r) => (
          <button
            key={r.type}
            onClick={() => setRelTool(r.type)}
            className={`flex h-9 items-center gap-2.5 rounded-lg border px-3 text-[13px] font-semibold transition ${
              relTool === r.type
                ? "border-cyan-500 bg-cyan-500/10 text-cyan-300"
                : "border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-zinc-600"
            }`}
          >
            <span className="w-4 text-center text-zinc-400">{r.glyph}</span>
            {r.label}
          </button>
        ))}
        <p className="px-1 text-[11px] leading-snug text-zinc-500">
          Pick a type, then drag from one class&rsquo;s edge to another to connect them.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <div className="text-[10px] font-bold uppercase tracking-[0.09em] text-zinc-500">Annotate</div>
        <button
          draggable
          onDragStart={(e) => e.dataTransfer.setData("application/lld-kind", "sticky")}
          onClick={() => addSticky(200, 160)}
          className="flex h-9 cursor-grab items-center gap-2.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 text-[13px] font-semibold text-zinc-200 transition hover:border-amber-400 active:cursor-grabbing"
        >
          <span className="size-2.5 rounded-[3px] bg-amber-400" />
          Sticky note
        </button>
      </div>
    </aside>
  );
}
