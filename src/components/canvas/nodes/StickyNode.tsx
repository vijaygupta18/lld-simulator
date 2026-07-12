"use client";

import { memo } from "react";
import { type NodeProps } from "@xyflow/react";
import { X } from "lucide-react";
import { useDiagram, type Sticky } from "@/store/diagramStore";

const COLORS = ["#facc15", "#fca5a5", "#86efac", "#93c5fd", "#f0abfc"];

export const StickyNode = memo(function StickyNode({ id, data, selected }: NodeProps) {
  const s = data as unknown as Sticky;
  const updateSticky = useDiagram((st) => st.updateSticky);
  const deleteSticky = useDiagram((st) => st.deleteSticky);

  return (
    <div
      className={`flex w-[190px] flex-col rounded-md shadow-lg transition-shadow ${selected ? "ring-2 ring-zinc-900/40" : ""}`}
      style={{ background: s.color }}
    >
      <div className="flex items-center justify-between px-1.5 pt-1">
        <div className="flex gap-1">
          {COLORS.map((c) => (
            <button
              key={c}
              className="nodrag size-3 rounded-full border border-black/20"
              style={{ background: c }}
              onClick={() => updateSticky(id, { color: c })}
              aria-label="note color"
            />
          ))}
        </div>
        <button className="nodrag grid size-4 place-items-center rounded text-black/50 hover:bg-black/10 hover:text-black/80" onClick={() => deleteSticky(id)} aria-label="delete note">
          <X className="size-3.5" />
        </button>
      </div>
      <textarea
        value={s.text}
        onChange={(e) => updateSticky(id, { text: e.target.value })}
        placeholder="Write a note…"
        className="nodrag min-h-[84px] w-full resize-none rounded-b-md bg-transparent px-2.5 py-1.5 text-[12.5px] leading-snug text-zinc-900 outline-none placeholder:text-zinc-900/40"
      />
    </div>
  );
});
