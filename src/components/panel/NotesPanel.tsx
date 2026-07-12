"use client";

import { useActive, useDiagram } from "@/store/diagramStore";

export function NotesPanel() {
  const notes = useActive((t) => t.notes);
  const readOnly = useActive((t) => t.readOnly);
  const setNotes = useDiagram((s) => s.setNotes);

  return (
    <div className="flex h-full flex-col p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[11px] font-bold uppercase tracking-wide text-zinc-500">Scratch notes</span>
        <span className="text-[11px] text-zinc-600">saved automatically</span>
      </div>
      <textarea
        value={notes ?? ""}
        readOnly={readOnly}
        onChange={(e) => setNotes(e.target.value)}
        placeholder={
          readOnly
            ? "This is a read-only reference tab."
            : "Jot down your approach, trade-offs, edge cases, patterns to remember…\n\nThese notes are saved with this diagram and persist across reloads."
        }
        className="min-h-0 flex-1 resize-none rounded-lg border border-zinc-800 bg-zinc-900 p-3 font-mono text-[12.5px] leading-relaxed text-zinc-200 outline-none placeholder:text-zinc-600 focus:border-cyan-600 disabled:opacity-60"
      />
    </div>
  );
}
