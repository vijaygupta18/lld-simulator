// Problem-spec parsers and model builder, ported from the ClassForge single-file app.
// Pure functions — no DOM, no localStorage.

import type {
  Problem,
  ProblemClassSpec,
  ProblemRelSpec,
  ClassModel,
  Relationship,
  Diagram,
  Attribute,
  Method,
  Visibility,
} from "@/types/model";

/** Decode the &lt; &gt; &amp; HTML entities used inside problem specs. */
export function deent(s: string): string {
  return String(s).replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
}

/** Lower-case the first character; falls back to "obj" for empty input. */
export const lower = (s: string): string => (s ? s[0].toLowerCase() + s.slice(1) : "obj");

/** Upper-case the first character. */
export const cap = (s: string): string => (s ? s[0].toUpperCase() + s.slice(1) : s);

/** Naive English pluralisation matching the source app. */
export function plural(s: string): string {
  return /[sxz]$/.test(s) || /(ch|sh)$/.test(s)
    ? s + "es"
    : /[^aeiou]y$/.test(s)
      ? s.slice(0, -1) + "ies"
      : s + "s";
}

/** True when a UML multiplicity denotes "many" (contains * or an upper bound > 1). */
export function isMany(m: string): boolean {
  if (!m) return false;
  if (m.indexOf("*") >= 0) return true;
  const up = m.indexOf("..") >= 0 ? m.split("..")[1] : m;
  const n = parseInt(up, 10);
  return !isNaN(n) && n > 1;
}

/**
 * Parse a compact attribute spec: "<vis> name: Type [= default]".
 * Port of the original `A` helper.
 */
export function parseAttr(spec: string): Attribute {
  spec = deent(spec);
  const m = spec.match(/^([+\-#~])\s*(\w+)\s*:\s*([^=]+?)(?:\s*=\s*(.+))?$/);
  if (!m) {
    return { vis: "-", name: spec, type: "Object", static: false, final: false, def: "" };
  }
  return {
    vis: m[1] as Visibility,
    name: m[2],
    type: m[3].trim(),
    def: (m[4] || "").trim(),
    static: false,
    final: false,
  };
}

/**
 * Parse a compact method spec: "<vis> name(Type arg,...): Ret [*static|*abstract]".
 * Port of the original `M` helper.
 */
export function parseMethod(spec: string): Method {
  let abstract = false;
  let stat = false;
  spec = deent(spec);
  spec = spec
    .replace(/\*abstract/, () => {
      abstract = true;
      return "";
    })
    .replace(/\*static/, () => {
      stat = true;
      return "";
    })
    .trim();
  const m = spec.match(/^([+\-#~])\s*(\w+)\s*\(([^)]*)\)\s*:\s*(.+)$/);
  if (!m) {
    return { vis: "+", name: spec, params: "", ret: "void", static: false, abstract: false };
  }
  return {
    vis: m[1] as Visibility,
    name: m[2],
    params: m[3].trim(),
    ret: m[4].trim(),
    static: stat,
    abstract,
  };
}

/** Lay classes out on a 4-column grid, mutating each class's x/y. */
export function layoutGrid(classes: ClassModel[]): void {
  const cols = 4;
  const gx = 300;
  const gy = 340;
  const x0 = 60;
  const y0 = 70;
  classes.forEach((c, i) => {
    c.x = x0 + (i % cols) * gx;
    c.y = y0 + Math.floor(i / cols) * gy;
  });
}

/**
 * Build a full Diagram from a Problem spec.
 * `nid` is an id-generator callback so the caller controls the id sequence.
 * Port of the original `buildModel`.
 */
export function buildModel(p: Problem, nid: () => string): Diagram {
  const classes: ClassModel[] = [];
  const rels: Relationship[] = [];
  const byName: Record<string, ClassModel> = {};

  for (const [name, kind, def] of p.classes as ProblemClassSpec[]) {
    const d = def || {};
    const c: ClassModel = {
      id: nid(),
      name,
      stereotype: kind,
      generics: deent(d.gen || ""),
      x: 0,
      y: 0,
      attrs: (d.a || []).map(parseAttr),
      methods: (d.m || []).map(parseMethod),
      ctors: [],
      enumVals: (d.vals || []).map(deent),
      note: deent(d.note || ""),
    };
    byName[name] = c;
    classes.push(c);
  }

  for (const [from, to, type, extra] of (p.rels || []) as ProblemRelSpec[]) {
    const f = byName[from];
    const t = byName[to];
    if (!f || !t) continue;
    const e = extra || {};
    rels.push({
      id: nid(),
      from: f.id,
      to: t.id,
      type,
      label: e.label ?? "",
      role: e.role ?? "",
      srcMult: e.srcMult ?? "",
      dstMult: e.dstMult ?? "",
    });
  }

  layoutGrid(classes);
  return { classes, rels, pkg: "" };
}
