"use client";

import { Pen, Eraser, Trash2 } from "lucide-react";
import { usePenStore, PEN_COLORS, PEN_SIZES } from "@/store/penStore";

export function PenToolbar() {
  const tool = usePenStore((s) => s.tool);
  const color = usePenStore((s) => s.color);
  const size = usePenStore((s) => s.size);
  const strokes = usePenStore((s) => s.strokes);
  const setTool = usePenStore((s) => s.setTool);
  const setColor = usePenStore((s) => s.setColor);
  const setSize = usePenStore((s) => s.setSize);
  const clearStrokes = usePenStore((s) => s.clearStrokes);

  return (
    <div className="pointer-events-auto fixed bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900/90 p-1 shadow-lg backdrop-blur">
      <button
        onClick={() => setTool(tool === "pen" ? "off" : "pen")}
        className={`flex h-8 w-8 items-center justify-center rounded transition-colors ${
          tool === "pen"
            ? "bg-cyan-500/20 text-cyan-400"
            : "text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
        }`}
        title="Pen (draw on canvas)"
        aria-label="Pen tool"
        aria-pressed={tool === "pen"}
      >
        <Pen className="h-4 w-4" />
      </button>
      <button
        onClick={() => setTool(tool === "eraser" ? "off" : "eraser")}
        className={`flex h-8 w-8 items-center justify-center rounded transition-colors ${
          tool === "eraser"
            ? "bg-rose-500/20 text-rose-400"
            : "text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
        }`}
        title="Eraser"
        aria-label="Eraser tool"
        aria-pressed={tool === "eraser"}
      >
        <Eraser className="h-4 w-4" />
      </button>

      {tool !== "off" && (
        <>
          <div className="mx-1 h-5 w-px bg-zinc-700" />

          <div className="flex items-center gap-1">
            {PEN_COLORS.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                className={`h-5 w-5 rounded-full border transition-transform ${
                  color === c
                    ? "scale-110 border-white"
                    : "border-zinc-600 hover:scale-105"
                }`}
                style={{ backgroundColor: c }}
                title={c}
                aria-label={`Pen color ${c}`}
              />
            ))}
          </div>

          <div className="mx-1 h-5 w-px bg-zinc-700" />

          <div className="flex items-center gap-1">
            {PEN_SIZES.map((s) => (
              <button
                key={s}
                onClick={() => setSize(s)}
                className={`flex h-7 w-7 items-center justify-center rounded transition-colors ${
                  size === s ? "bg-zinc-700" : "hover:bg-zinc-800"
                }`}
                title={`${s}px stroke width`}
                aria-label={`Stroke width ${s}px`}
              >
                <span
                  className="rounded-full bg-zinc-200"
                  style={{
                    width: `${Math.min(s + 2, 16)}px`,
                    height: `${Math.min(s + 2, 16)}px`,
                  }}
                />
              </button>
            ))}
          </div>
        </>
      )}

      {strokes.length > 0 && (
        <>
          <div className="mx-1 h-5 w-px bg-zinc-700" />
          <button
            onClick={clearStrokes}
            className="flex h-8 w-8 items-center justify-center rounded text-zinc-500 transition-colors hover:bg-zinc-800 hover:text-rose-400"
            title="Clear drawing"
            aria-label="Clear drawing"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </>
      )}
    </div>
  );
}
