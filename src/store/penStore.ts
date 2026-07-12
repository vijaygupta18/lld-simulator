"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type PenTool = "off" | "pen" | "eraser";

export interface Stroke {
  id: string;
  points: [number, number][];
  color: string;
  size: number;
}

// Module-level counter for SSR-safe id generation (no Date.now()/Math.random at
// module top-level). Ids are only ever produced inside actions, on the client.
let strokeCounter = 0;
function nextStrokeId(): string {
  strokeCounter += 1;
  return `stroke-${strokeCounter}-${Date.now().toString(36)}`;
}

export const PEN_COLORS = [
  "#22d3ee", // cyan (default)
  "#f43f5e", // rose
  "#fbbf24", // amber
  "#a78bfa", // violet
  "#f4f4f5", // white-ish
];
export const PEN_SIZES = [3, 6, 12];

interface PenState {
  tool: PenTool;
  color: string;
  size: number;
  strokes: Stroke[];
  setTool: (tool: PenTool) => void;
  setColor: (color: string) => void;
  setSize: (size: number) => void;
  addStroke: (stroke: Omit<Stroke, "id"> & { id?: string }) => void;
  eraseAt: (x: number, y: number, radius?: number) => void;
  clearStrokes: () => void;
}

const DEFAULT_ERASER_RADIUS = 14;

export const usePenStore = create<PenState>()(
  persist(
    (set) => ({
      tool: "off",
      color: PEN_COLORS[0],
      size: PEN_SIZES[0],
      strokes: [],
      setTool: (tool) => set({ tool }),
      setColor: (color) => set({ color }),
      setSize: (size) => set({ size }),
      addStroke: (stroke) =>
        set((s) => ({
          strokes: [...s.strokes, { ...stroke, id: stroke.id ?? nextStrokeId() }],
        })),
      eraseAt: (x, y, radius = DEFAULT_ERASER_RADIUS) => {
        const r2 = radius * radius;
        set((s) => ({
          strokes: s.strokes.filter((stroke) => {
            for (const [px, py] of stroke.points) {
              const dx = px - x;
              const dy = py - y;
              if (dx * dx + dy * dy < r2) return false;
            }
            return true;
          }),
        }));
      },
      clearStrokes: () => set({ strokes: [] }),
    }),
    {
      name: "classforge-pen",
      version: 1,
      skipHydration: true,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        strokes: state.strokes,
        color: state.color,
        size: state.size,
      }),
    }
  )
);
