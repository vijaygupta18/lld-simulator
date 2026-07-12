"use client";

import { memo } from "react";
import { useInternalNode, type EdgeProps } from "@xyflow/react";
import type { Relationship, RelType } from "@/types/model";

interface Pt {
  x: number;
  y: number;
}

const DASH: Record<RelType, boolean> = {
  inheritance: false,
  realization: true,
  composition: false,
  aggregation: false,
  association: false,
  dependency: true,
};
// head at target ("to") vs source ("from")
const HEAD_AT_TO: Record<RelType, boolean> = {
  inheritance: true,
  realization: true,
  association: true,
  dependency: true,
  composition: false,
  aggregation: false,
};

function border(cx: number, cy: number, hw: number, hh: number, px: number, py: number): Pt {
  const dx = px - cx,
    dy = py - cy;
  if (!dx && !dy) return { x: cx, y: cy };
  const s = 1 / Math.max(Math.abs(dx) / hw, Math.abs(dy) / hh);
  return { x: cx + dx * s, y: cy + dy * s };
}
const add = (p: Pt, v: Pt, s: number): Pt => ({ x: p.x + v.x * s, y: p.y + v.y * s });
const poly = (pts: Pt[]) => pts.map((p) => `${p.x} ${p.y}`).join(" L");

export const RelEdge = memo(function RelEdge({ source, target, data, selected }: EdgeProps) {
  const sNode = useInternalNode(source);
  const tNode = useInternalNode(target);
  if (!sNode || !tNode) return null;
  const rel = (data as { rel: Relationship }).rel;

  const sw = (sNode.measured.width ?? 176) / 2,
    sh = (sNode.measured.height ?? 100) / 2;
  const tw = (tNode.measured.width ?? 176) / 2,
    th = (tNode.measured.height ?? 100) / 2;
  const sc: Pt = { x: sNode.internals.positionAbsolute.x + sw, y: sNode.internals.positionAbsolute.y + sh };
  const tc: Pt = { x: tNode.internals.positionAbsolute.x + tw, y: tNode.internals.positionAbsolute.y + th };

  const start = border(sc.x, sc.y, sw, sh, tc.x, tc.y);
  const end = border(tc.x, tc.y, tw, th, sc.x, sc.y);

  let vx = end.x - start.x,
    vy = end.y - start.y;
  const len = Math.hypot(vx, vy) || 1;
  vx /= len;
  vy /= len;
  const u: Pt = { x: vx, y: vy };
  const perp: Pt = { x: -u.y, y: u.x };

  const col = selected ? "var(--color-cyan-400)" : "var(--z-500)";
  const strokeW = selected ? 2.2 : 1.5;
  let lineStart = start,
    lineEnd = end;
  let head: React.ReactNode = null;

  if (HEAD_AT_TO[rel.type]) {
    const T = end;
    if (rel.type === "inheritance" || rel.type === "realization") {
      const L = 15,
        W = 9,
        back = add(T, u, -L);
      head = <path d={`M${poly([T, add(back, perp, W), add(back, perp, -W)])} Z`} fill="var(--z-950)" stroke={col} strokeWidth={1.4} />;
      lineEnd = back;
    } else {
      const L = 13,
        W = 8,
        b1 = add(add(T, u, -L), perp, W),
        b2 = add(add(T, u, -L), perp, -W);
      head = <path d={`M${T.x} ${T.y} L${b1.x} ${b1.y} M${T.x} ${T.y} L${b2.x} ${b2.y}`} stroke={col} strokeWidth={strokeW} fill="none" />;
    }
  } else {
    const T = start,
      L = 11,
      W = 7;
    const near = T,
      mid1 = add(add(T, u, L), perp, W),
      far = add(T, u, 2 * L),
      mid2 = add(add(T, u, L), perp, -W);
    head = <path d={`M${poly([near, mid1, far, mid2])} Z`} fill={rel.type === "composition" ? col : "var(--z-950)"} stroke={col} strokeWidth={1.4} />;
    lineStart = far;
  }

  const mid: Pt = { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 };
  const labelText = rel.role || rel.label;

  return (
    <>
      <path
        d={`M${lineStart.x} ${lineStart.y} L${lineEnd.x} ${lineEnd.y}`}
        stroke={col}
        strokeWidth={strokeW}
        fill="none"
        strokeDasharray={DASH[rel.type] ? "6 4" : undefined}
      />
      {head}
      {rel.srcMult ? <text className="fill-zinc-500 text-[10px]" x={add(add(start, u, 20), perp, -6).x} y={add(add(start, u, 20), perp, -6).y}>{rel.srcMult}</text> : null}
      {rel.dstMult ? <text className="fill-zinc-500 text-[10px]" x={add(add(end, u, -20), perp, -6).x} y={add(add(end, u, -20), perp, -6).y}>{rel.dstMult}</text> : null}
      {labelText ? <text className="fill-zinc-400 text-[10px]" textAnchor="middle" x={add(mid, perp, -7).x} y={add(mid, perp, -7).y}>{labelText}</text> : null}
      <path d={`M${start.x} ${start.y} L${end.x} ${end.y}`} stroke="transparent" strokeWidth={16} fill="none" style={{ pointerEvents: "stroke", cursor: "pointer" }} />
    </>
  );
});
