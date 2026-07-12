"use client";

import { X, Lock } from "lucide-react";
import { useDiagram } from "@/store/diagramStore";

export function CanvasTabBar() {
  const tabs = useDiagram((s) => s.tabs);
  const activeId = useDiagram((s) => s.activeId);
  const switchTab = useDiagram((s) => s.switchTab);
  const closeTab = useDiagram((s) => s.closeTab);

  if (tabs.length <= 1) return null;

  return (
    <div className="flex h-9 shrink-0 items-center gap-1 overflow-x-auto border-b border-zinc-800 bg-zinc-950 px-2">
      {tabs.map((tab) => (
        <div
          key={tab.id}
          role="button"
          tabIndex={0}
          onClick={() => switchTab(tab.id)}
          onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), switchTab(tab.id))}
          className={`group flex h-7 cursor-pointer items-center gap-1.5 rounded-md px-3 text-[12px] font-medium transition-colors ${
            tab.id === activeId ? "bg-zinc-800 text-zinc-100" : "text-zinc-500 hover:bg-zinc-900 hover:text-zinc-300"
          }`}
        >
          {tab.readOnly && <Lock className="size-3 text-cyan-400" />}
          <span className="max-w-[180px] truncate">{tab.label}</span>
          {tab.readOnly && <span className="rounded bg-cyan-500/10 px-1 py-0.5 text-[8px] font-bold tracking-wide text-cyan-400">REF</span>}
          {tab.id !== "main" && (
            <button
              type="button"
              aria-label={`Close ${tab.label}`}
              onClick={(e) => {
                e.stopPropagation();
                closeTab(tab.id);
              }}
              className="ml-0.5 grid size-4 place-items-center rounded text-zinc-500 hover:bg-zinc-700 hover:text-zinc-200"
            >
              <X className="size-3" />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
