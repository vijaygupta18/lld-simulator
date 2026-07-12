"use client";

import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { useStore, type ReactFlowState } from "@xyflow/react";
import { getStroke } from "perfect-freehand";
import { usePenStore } from "@/store/penStore";

/* ---------- cursor helpers ---------- */

function buildPenCursor(color: string): string {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='28' height='28' viewBox='0 0 28 28'>
    <path d='M2 2 L8 4 L24 20 L20 24 L4 8 Z' fill='${color}' stroke='white' stroke-width='1.5' stroke-linejoin='round'/>
    <path d='M18 18 L24 24' stroke='white' stroke-width='1.5' stroke-linecap='round'/>
    <circle cx='2.5' cy='2.5' r='1.6' fill='white' stroke='${color}' stroke-width='1'/>
  </svg>`;
  return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}") 2 2, crosshair`;
}

function buildEraserCursor(): string {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='28' height='28' viewBox='0 0 28 28'>
    <rect x='3' y='12' width='18' height='10' rx='2' transform='rotate(-35 12 17)' fill='#fda4af' stroke='white' stroke-width='1.5'/>
    <line x1='10' y1='8' x2='18' y2='16' stroke='white' stroke-width='1.5'/>
  </svg>`;
  return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}") 4 22, cell`;
}

/* ---------- perfect-freehand wrappers ---------- */

function outlineToPath(outline: number[][]): string {
  if (outline.length === 0) return "";
  const d: (string | number)[] = ["M", outline[0][0], outline[0][1], "Q"];
  for (let i = 0; i < outline.length; i++) {
    const [x0, y0] = outline[i];
    const [x1, y1] = outline[(i + 1) % outline.length];
    d.push(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2);
  }
  d.push("Z");
  return d.join(" ");
}

function strokeToPath(
  points: [number, number][],
  size: number,
  last: boolean
): string {
  const outline = getStroke(points, {
    size,
    thinning: 0.5,
    smoothing: 0.55,
    streamline: 0.55,
    simulatePressure: true,
    last,
  }) as number[][];
  return outlineToPath(outline);
}

/* ---------- eraser radius (screen px) ---------- */

const ERASER_RADIUS_SCREEN = 14;

/* ---------- component ---------- */

const selectTransform = (s: ReactFlowState) => s.transform;

export function PenOverlay() {
  // Viewport transform: [translateX, translateY, zoom].
  const [tx, ty, z] = useStore(selectTransform);

  const tool = usePenStore((s) => s.tool);
  const color = usePenStore((s) => s.color);
  const size = usePenStore((s) => s.size);
  const strokes = usePenStore((s) => s.strokes);
  const addStroke = usePenStore((s) => s.addStroke);
  const eraseAt = usePenStore((s) => s.eraseAt);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const [livePoints, setLivePoints] = useState<[number, number][]>([]);
  const drawingRef = useRef(false);

  const eraserRadiusFlow = ERASER_RADIUS_SCREEN / Math.max(z, 0.1);

  // Convert a screen point to flow coordinates using the current viewport
  // transform: (client - rectOrigin - translate) / zoom.
  const toFlow = useCallback(
    (clientX: number, clientY: number): [number, number] => {
      const rect = svgRef.current?.getBoundingClientRect();
      const left = rect?.left ?? 0;
      const top = rect?.top ?? 0;
      return [(clientX - left - tx) / z, (clientY - top - ty) / z];
    },
    [tx, ty, z]
  );

  const onPointerDown = useCallback(
    (e: ReactPointerEvent<SVGSVGElement>) => {
      if (tool === "off") return;
      if (e.button !== 0) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture?.(e.pointerId);
      drawingRef.current = true;
      const pt = toFlow(e.clientX, e.clientY);
      if (tool === "pen") {
        setLivePoints([pt]);
      } else {
        eraseAt(pt[0], pt[1], eraserRadiusFlow);
      }
    },
    [tool, toFlow, eraseAt, eraserRadiusFlow]
  );

  const onPointerMove = useCallback(
    (e: ReactPointerEvent<SVGSVGElement>) => {
      if (!drawingRef.current) return;

      // Use coalesced events so fast flicks keep intermediate samples.
      const native = e.nativeEvent;
      const raws =
        typeof native.getCoalescedEvents === "function"
          ? native.getCoalescedEvents()
          : null;
      const events =
        raws && raws.length > 0
          ? raws
          : [{ clientX: e.clientX, clientY: e.clientY }];

      if (tool === "pen") {
        const newPts = events.map((ev) => toFlow(ev.clientX, ev.clientY));
        setLivePoints((pts) => [...pts, ...newPts]);
      } else if (tool === "eraser") {
        for (const ev of events) {
          const p = toFlow(ev.clientX, ev.clientY);
          eraseAt(p[0], p[1], eraserRadiusFlow);
        }
      }
    },
    [tool, toFlow, eraseAt, eraserRadiusFlow]
  );

  const finishStroke = useCallback(() => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    if (tool === "pen" && livePoints.length > 1) {
      addStroke({ points: livePoints, color, size });
    }
    setLivePoints([]);
  }, [tool, livePoints, color, size, addStroke]);

  const interactive = tool !== "off";

  const cursor = useMemo(() => {
    if (tool === "pen") return buildPenCursor(color);
    if (tool === "eraser") return buildEraserCursor();
    return "auto";
  }, [tool, color]);

  // Memoized committed-stroke paths (recompute only when strokes change).
  const committedPaths = useMemo(
    () =>
      strokes.map((s) => ({
        id: s.id,
        d: strokeToPath(s.points, s.size, true),
        color: s.color,
      })),
    [strokes]
  );

  const livePath = useMemo(
    () => (livePoints.length > 0 ? strokeToPath(livePoints, size, false) : ""),
    [livePoints, size]
  );

  return (
    <svg
      ref={svgRef}
      className="absolute inset-0 h-full w-full"
      style={{
        pointerEvents: interactive ? "auto" : "none",
        cursor,
        zIndex: 5,
        touchAction: interactive ? "none" : "auto",
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={finishStroke}
      onPointerCancel={finishStroke}
    >
      <g transform={`translate(${tx}, ${ty}) scale(${z})`}>
        {committedPaths.map((p) => (
          <path key={p.id} d={p.d} fill={p.color} />
        ))}
        {livePath && <path d={livePath} fill={color} />}
      </g>
    </svg>
  );
}
