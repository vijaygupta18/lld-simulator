import { toPng, toSvg } from "html-to-image";
import { getNodesBounds, getViewportForBounds, type ReactFlowInstance } from "@xyflow/react";
import { getActiveTab } from "@/store/diagramStore";
import type { ClassModel, Relationship } from "@/types/model";

const BG = "#18181b"; // zinc-900 — the app is dark
const PAD = 56;
const PIXEL_RATIO = 2;

let rfi: ReactFlowInstance | null = null;
export const setFlowInstance = (i: ReactFlowInstance) => {
  rfi = i;
};

function triggerDownload(dataUrl: string, filename: string) {
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

function slug(): string {
  const t = getActiveTab();
  return (t.problemTitle || t.label || "diagram").replace(/\s+/g, "-").replace(/[^\w-]/g, "").toLowerCase() || "diagram";
}

function viewportEl(): HTMLElement | null {
  return document.querySelector<HTMLElement>(".react-flow__viewport");
}

async function renderImage(kind: "png" | "svg"): Promise<string | null> {
  const el = viewportEl();
  if (!el || !rfi) return null;
  const nodes = rfi.getNodes();
  if (!nodes.length) return null;
  const bounds = getNodesBounds(nodes);
  const imageWidth = Math.ceil(bounds.width) + PAD * 2;
  const imageHeight = Math.ceil(bounds.height) + PAD * 2;
  const vp = getViewportForBounds(bounds, imageWidth, imageHeight, 0.2, 4, 0.05);
  const opts = {
    backgroundColor: BG,
    width: imageWidth,
    height: imageHeight,
    pixelRatio: PIXEL_RATIO,
    style: {
      width: `${imageWidth}px`,
      height: `${imageHeight}px`,
      transform: `translate(${vp.x}px, ${vp.y}px) scale(${vp.zoom})`,
    },
  };
  return kind === "png" ? toPng(el, opts) : toSvg(el, opts);
}

export interface ExportResult {
  ok: boolean;
  msg: string;
}

export async function exportPng(): Promise<ExportResult> {
  try {
    const url = await renderImage("png");
    if (!url) return { ok: false, msg: "Add some classes to the canvas first." };
    const name = `${slug()}.png`;
    triggerDownload(url, name);
    return { ok: true, msg: `Saved ${name}` };
  } catch (e) {
    return { ok: false, msg: "PNG export failed: " + (e as Error).message };
  }
}

export async function exportSvg(): Promise<ExportResult> {
  try {
    const url = await renderImage("svg");
    if (!url) return { ok: false, msg: "Add some classes to the canvas first." };
    const name = `${slug()}.svg`;
    triggerDownload(url, name);
    return { ok: true, msg: `Saved ${name}` };
  } catch (e) {
    return { ok: false, msg: "SVG export failed: " + (e as Error).message };
  }
}

export interface DiagramFile {
  schemaVersion: 1;
  app: "classforge";
  label?: string;
  problemTitle: string;
  pkg: string;
  classes: ClassModel[];
  rels: Relationship[];
}

export function exportJson(): ExportResult {
  try {
    const t = getActiveTab();
    if (!t.classes.length) return { ok: false, msg: "Nothing to export — the canvas is empty." };
    const file: DiagramFile = {
      schemaVersion: 1,
      app: "classforge",
      label: t.label,
      problemTitle: t.problemTitle,
      pkg: t.pkg,
      classes: t.classes,
      rels: t.rels,
    };
    const blob = new Blob([JSON.stringify(file, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const name = `${slug()}.classforge.json`;
    triggerDownload(url, name);
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return { ok: true, msg: `Saved ${name}` };
  } catch (e) {
    return { ok: false, msg: "JSON export failed: " + (e as Error).message };
  }
}

export interface ImportResult {
  ok: boolean;
  error?: string;
  data?: { classes: ClassModel[]; rels: Relationship[]; pkg: string; problemTitle: string; label?: string };
}

export async function readImport(file: File): Promise<ImportResult> {
  try {
    const j = JSON.parse(await file.text());
    if (!Array.isArray(j.classes) || !Array.isArray(j.rels)) return { ok: false, error: "Not a valid ClassForge diagram file." };
    return {
      ok: true,
      data: { classes: j.classes, rels: j.rels, pkg: j.pkg ?? "", problemTitle: j.problemTitle ?? "", label: j.label },
    };
  } catch {
    return { ok: false, error: "Could not parse the file as JSON." };
  }
}
