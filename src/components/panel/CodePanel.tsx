"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Download } from "lucide-react";
import { useDiagram, useActive } from "@/store/diagramStore";
import { generate } from "@/lib/codegen";
import type { Lang, CodeGenOptions } from "@/types/model";

const LANGS: { id: Lang; label: string; file: string }[] = [
  { id: "java", label: "Java", file: "Model.java" },
  { id: "python", label: "Python", file: "model.py" },
  { id: "typescript", label: "TypeScript", file: "model.ts" },
  { id: "javascript", label: "JavaScript", file: "model.js" },
  { id: "cpp", label: "C++", file: "model.cpp" },
  { id: "csharp", label: "C#", file: "Model.cs" },
];

const OPTS: { key: keyof CodeGenOptions; label: string }[] = [
  { key: "ctor", label: "Constructor" },
  { key: "getters", label: "Getters/Setters" },
  { key: "tostring", label: "toString" },
  { key: "equals", label: "equals/hashCode" },
  { key: "comments", label: "Doc comments" },
];

export function CodePanel() {
  const classes = useActive((t) => t.classes);
  const rels = useActive((t) => t.rels);
  const pkg = useActive((t) => t.pkg);
  const lang = useDiagram((s) => s.lang);
  const setLang = useDiagram((s) => s.setLang);
  const opts = useDiagram((s) => s.opts);
  const toggleOpt = useDiagram((s) => s.toggleOpt);
  const [copied, setCopied] = useState(false);

  const code = useMemo(() => generate({ classes, rels, pkg }, lang, opts), [classes, rels, pkg, lang, opts]);
  const file = LANGS.find((l) => l.id === lang)!.file;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {}
  };
  const download = () => {
    const blob = new Blob([code], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = file;
    a.click();
  };

  return (
    <div className="flex h-full flex-col">
      <div className="sticky top-0 flex flex-wrap items-center gap-2 border-b border-zinc-800 bg-zinc-950 p-2.5">
        <div className="flex gap-0.5 rounded-lg border border-zinc-800 bg-zinc-900 p-0.5">
          {LANGS.map((l) => (
            <button
              key={l.id}
              onClick={() => setLang(l.id)}
              className={`h-7 rounded-md px-2.5 text-[12px] font-semibold transition ${lang === l.id ? "bg-cyan-600 text-white" : "text-zinc-400 hover:text-zinc-200"}`}
            >
              {l.label}
            </button>
          ))}
        </div>
        <div className="flex-1" />
        <button onClick={copy} className="inline-flex h-7 items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-2.5 text-[12px] font-medium text-zinc-200 hover:bg-zinc-800">
          {copied ? <Check className="size-3.5 text-emerald-400" /> : <Copy className="size-3.5" />} {copied ? "Copied" : "Copy"}
        </button>
        <button onClick={download} className="inline-flex h-7 items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-2.5 text-[12px] font-medium text-zinc-200 hover:bg-zinc-800">
          <Download className="size-3.5" /> Download
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5 border-b border-zinc-800 bg-zinc-900/40 p-2.5">
        {OPTS.map((o) => (
          <button
            key={o.key}
            onClick={() => toggleOpt(o.key)}
            className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${opts[o.key] ? "border-cyan-500 bg-cyan-600 text-white" : "border-zinc-700 bg-zinc-900 text-zinc-400"}`}
          >
            {o.label}
          </button>
        ))}
      </div>

      <pre className="flex-1 overflow-auto p-4 font-mono text-[12px] leading-relaxed text-zinc-200">{code}</pre>
    </div>
  );
}
