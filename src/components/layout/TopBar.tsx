"use client";

import { useEffect, useRef, useState } from "react";
import { Boxes, Coffee, FolderOpen, Sparkles, Trash2, Trophy, Download, Upload, Image as ImageIcon, Braces, FileCode, ChevronDown } from "lucide-react";
import { useDiagram, useActive } from "@/store/diagramStore";
import { PROBLEMS } from "@/data/problems";
import { exportPng, exportSvg, exportJson, readImport, type ExportResult } from "@/lib/exportCanvas";

export function TopBar({ onOpenProblems, onScore, onSupport }: { onOpenProblems: () => void; onScore: () => void; onSupport: () => void }) {
  const loadProblem = useDiagram((s) => s.loadProblem);
  const clear = useDiagram((s) => s.clear);
  const loadDiagram = useDiagram((s) => s.loadDiagram);
  const practice = useActive((t) => t.practice);
  const [exportOpen, setExportOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!exportOpen) return;
    const h = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setExportOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [exportOpen]);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const doExport = async (fn: () => ExportResult | Promise<ExportResult>) => {
    setExportOpen(false);
    const r = await fn();
    flash(r.msg);
  };

  const onImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const res = await readImport(file);
    if (res.ok && res.data) {
      loadDiagram(res.data);
      flash("Loaded " + (res.data.problemTitle || res.data.label || "diagram"));
    } else flash(res.error ?? "Import failed.");
  };

  const btn = "inline-flex h-8 items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-3 text-[13px] font-medium text-zinc-200 transition hover:bg-zinc-800";

  return (
    <header className="relative z-30 flex flex-wrap items-center gap-2.5 border-b border-zinc-800 bg-zinc-950/80 px-4 py-2.5 backdrop-blur">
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

      <button onClick={onOpenProblems} className="inline-flex h-8 items-center gap-2 rounded-lg bg-cyan-600 px-3 text-[13px] font-semibold text-white transition hover:bg-cyan-500">
        <FolderOpen className="size-4" /> LLD Problems
      </button>
      <button onClick={() => loadProblem(PROBLEMS[0])} className={btn}>
        <Sparkles className="size-4" /> Sample
      </button>

      <div className="relative" ref={menuRef}>
        <button onClick={() => setExportOpen((o) => !o)} className={btn}>
          <Download className="size-4" /> Export <ChevronDown className="size-3.5 opacity-70" />
        </button>
        {exportOpen && (
          <div className="absolute left-0 top-9 z-50 w-44 overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900 py-1 shadow-xl">
            {([
              { icon: ImageIcon, label: "PNG image", fn: exportPng },
              { icon: FileCode, label: "SVG vector", fn: exportSvg },
              { icon: Braces, label: "JSON (reloadable)", fn: exportJson },
            ] as { icon: typeof ImageIcon; label: string; fn: () => ExportResult | Promise<ExportResult> }[]).map((o) => (
              <button
                key={o.label}
                onClick={() => doExport(o.fn)}
                className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-[12.5px] text-zinc-300 hover:bg-zinc-800"
              >
                <o.icon className="size-4 text-zinc-500" /> {o.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <button onClick={() => fileRef.current?.click()} className={btn}>
        <Upload className="size-4" /> Import
      </button>
      <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onImport} />

      <button onClick={clear} className={btn}>
        <Trash2 className="size-4" /> Clear
      </button>

      <div className="flex-1" />

      {practice ? (
        <button onClick={onScore} className="inline-flex h-8 items-center gap-2 rounded-lg border border-cyan-600 bg-cyan-600/15 px-3 text-[13px] font-semibold text-cyan-300 transition hover:bg-cyan-600/25">
          <Trophy className="size-4" /> Score my solution
        </button>
      ) : null}

      <button
        onClick={onSupport}
        className="inline-flex h-8 items-center gap-2 rounded-lg bg-gradient-to-b from-amber-300 to-amber-500 px-3 text-[13px] font-bold text-amber-950 shadow-md shadow-amber-500/30 transition hover:brightness-105"
      >
        <Coffee className="size-4" /> Buy me a coffee
      </button>

      {toast && (
        <div className="fixed bottom-5 left-1/2 z-[70] -translate-x-1/2 rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2 text-[13px] font-medium text-zinc-100 shadow-2xl">
          {toast}
        </div>
      )}
    </header>
  );
}
