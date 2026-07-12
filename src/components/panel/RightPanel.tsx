"use client";

import { useMemo, useState } from "react";
import { useActive, useDiagram } from "@/store/diagramStore";
import { validate } from "@/lib/validate";
import { Inspector } from "./Inspector";
import { Issues } from "./Issues";
import { CodePanel } from "./CodePanel";
import { NotesPanel } from "./NotesPanel";

type Tab = "inspector" | "issues" | "code" | "notes";

export function RightPanel() {
  const [tab, setTab] = useState<Tab>("inspector");
  const classes = useActive((t) => t.classes);
  const rels = useActive((t) => t.rels);
  const pkg = useActive((t) => t.pkg);

  const notes = useActive((t) => t.notes);
  const issues = useMemo(() => validate({ classes, rels, pkg }), [classes, rels, pkg]);
  const errCount = issues.filter((i) => i.severity === "error").length;
  const hasNotes = !!(notes ?? "").trim();

  return (
    <aside className="flex w-[400px] shrink-0 flex-col border-l border-zinc-800 bg-zinc-950">
      <div className="flex shrink-0 border-b border-zinc-800">
        {(["inspector", "issues", "code", "notes"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex h-11 flex-1 items-center justify-center gap-1.5 text-[12.5px] font-semibold capitalize transition ${
              tab === t ? "border-b-2 border-cyan-500 text-cyan-400" : "text-zinc-500 hover:text-zinc-300"
            }`}
          >
            {t === "issues" ? "Issues" : t}
            {t === "issues" && (
              <span className={`grid h-[18px] min-w-[18px] place-items-center rounded-full px-1.5 text-[11px] font-bold text-white ${errCount ? "bg-red-500" : "bg-emerald-600"}`}>
                {issues.length}
              </span>
            )}
            {t === "notes" && hasNotes && <span className="size-1.5 rounded-full bg-cyan-400" />}
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {tab === "inspector" && <Inspector />}
        {tab === "issues" && <Issues issues={issues} />}
        {tab === "code" && <CodePanel />}
        {tab === "notes" && <NotesPanel />}
      </div>
    </aside>
  );
}
