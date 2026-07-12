"use client";

import { memo, useEffect, useRef } from "react";
import { NodeResizer, type NodeProps } from "@xyflow/react";
import { X, Bold, Italic } from "lucide-react";
import { useDiagram, type Sticky } from "@/store/diagramStore";

// Vivid note colors — saturated enough to read against the dark canvas,
// paired with near-black text for strong contrast.
const COLORS = ["#fde047", "#fb923c", "#f87171", "#34d399", "#38bdf8", "#c084fc", "#f9a8d4"];

export const StickyNode = memo(function StickyNode({ id, data, selected }: NodeProps) {
  const s = data as unknown as Sticky;
  const updateSticky = useDiagram((st) => st.updateSticky);
  const deleteSticky = useDiagram((st) => st.deleteSticky);
  const bodyRef = useRef<HTMLDivElement>(null);

  // Seed the editable body once (and only when not focused, to avoid clobbering the caret).
  useEffect(() => {
    const el = bodyRef.current;
    if (el && document.activeElement !== el && el.innerHTML !== (s.text || "")) {
      el.innerHTML = s.text || "";
    }
  }, [s.text]);

  const fmt = (cmd: "bold" | "italic") => {
    bodyRef.current?.focus();
    document.execCommand(cmd);
    if (bodyRef.current) updateSticky(id, { text: bodyRef.current.innerHTML });
  };

  return (
    <div
      className={`flex h-full w-full flex-col overflow-hidden rounded-lg shadow-xl ring-1 ring-black/10 ${selected ? "ring-2 ring-zinc-900/50" : ""}`}
      style={{ background: s.color }}
    >
      <NodeResizer
        color="#18181b"
        isVisible={selected}
        minWidth={140}
        minHeight={90}
        onResizeEnd={(_, p) => updateSticky(id, { w: Math.round(p.width), h: Math.round(p.height) })}
      />
      <div className="flex items-center justify-between gap-1 border-b border-black/10 bg-black/5 px-1.5 py-1">
        <div className="flex items-center gap-1">
          {COLORS.map((c) => (
            <button
              key={c}
              className="nodrag size-3 rounded-full border border-black/25 transition-transform hover:scale-110"
              style={{ background: c }}
              onClick={() => updateSticky(id, { color: c })}
              aria-label="note color"
            />
          ))}
        </div>
        <div className="flex items-center gap-0.5">
          <button className="nodrag grid size-5 place-items-center rounded text-black/60 hover:bg-black/10 hover:text-black" onMouseDown={(e) => { e.preventDefault(); fmt("bold"); }} aria-label="bold">
            <Bold className="size-3.5" strokeWidth={2.5} />
          </button>
          <button className="nodrag grid size-5 place-items-center rounded text-black/60 hover:bg-black/10 hover:text-black" onMouseDown={(e) => { e.preventDefault(); fmt("italic"); }} aria-label="italic">
            <Italic className="size-3.5" strokeWidth={2.5} />
          </button>
          <button className="nodrag grid size-5 place-items-center rounded text-black/60 hover:bg-black/10 hover:text-black" onClick={() => deleteSticky(id)} aria-label="delete note">
            <X className="size-4" />
          </button>
        </div>
      </div>
      <div
        ref={bodyRef}
        contentEditable
        suppressContentEditableWarning
        onInput={(e) => updateSticky(id, { text: (e.target as HTMLDivElement).innerHTML })}
        data-placeholder="Write a note…  (⌘/Ctrl+B bold · ⌘/Ctrl+I italic)"
        className="nodrag sticky-body flex-1 overflow-auto px-2.5 py-2 text-[13px] font-medium leading-snug text-zinc-900 outline-none"
      />
    </div>
  );
});
