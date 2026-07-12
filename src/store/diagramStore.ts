"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type {
  ClassModel,
  Relationship,
  Diagram,
  Stereotype,
  RelType,
  Lang,
  CodeGenOptions,
  Problem,
} from "@/types/model";
import { buildModel } from "@/lib/parse";

let idc = 1;
const nid = (p: string) => p + idc++;
let tabc = 1;

export interface Selection {
  kind: "class" | "rel";
  id: string;
}

export interface PracticeState {
  id: string;
  title: string;
  statement: string;
  reqs: string[];
  ref: Diagram;
  pcount: number;
  rcount: number;
}

export interface Sticky {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  text: string;
  color: string;
}

export interface Tab {
  id: string;
  label: string;
  readOnly: boolean;
  classes: ClassModel[];
  rels: Relationship[];
  pkg: string;
  problemTitle: string;
  practice: PracticeState | null;
  notes: string;
  stickies: Sticky[];
}

const MAIN = "main";

interface DiagramStore {
  tabs: Tab[];
  activeId: string;
  selected: Selection | null;
  lang: Lang;
  opts: CodeGenOptions;
  relTool: RelType;
  _idc: number;

  select: (s: Selection | null) => void;
  setLang: (l: Lang) => void;
  toggleOpt: (k: keyof CodeGenOptions) => void;
  setRelTool: (t: RelType) => void;
  setNotes: (n: string) => void;

  switchTab: (id: string) => void;
  closeTab: (id: string) => void;

  addClass: (stereotype: Stereotype, x: number, y: number) => void;
  updateClass: (id: string, patch: Partial<ClassModel>) => void;
  deleteClass: (id: string) => void;
  moveClass: (id: string, x: number, y: number) => void;

  addRel: (from: string, to: string, type: RelType) => void;
  updateRel: (id: string, patch: Partial<Relationship>) => void;
  deleteRel: (id: string) => void;

  addSticky: (x: number, y: number) => void;
  updateSticky: (id: string, patch: Partial<Sticky>) => void;
  deleteSticky: (id: string) => void;
  moveSticky: (id: string, x: number, y: number) => void;

  loadProblem: (p: Problem) => void;
  startPractice: (p: Problem) => void;
  revealReference: () => void;
  exitPractice: () => void;
  clear: () => void;
  loadDiagram: (d: { classes: ClassModel[]; rels: Relationship[]; pkg?: string; problemTitle?: string; label?: string }) => void;
}

function newClass(stereotype: Stereotype, x: number, y: number, index: number): ClassModel {
  const isEnum = stereotype === "enum";
  return {
    id: nid("c"),
    name: "NewClass" + index,
    stereotype,
    generics: "",
    x,
    y,
    attrs: isEnum ? [] : [{ vis: "-", name: "id", type: "long", def: "", static: false, final: false }],
    methods: isEnum ? [] : [{ vis: "+", name: "doWork", params: "", ret: "void", static: false, abstract: false }],
    ctors: [],
    enumVals: isEnum ? ["VALUE_1"] : [],
    note: "",
  };
}

const emptyTab = (): Tab => ({ id: MAIN, label: "My Design", readOnly: false, classes: [], rels: [], pkg: "", problemTitle: "", practice: null, notes: "", stickies: [] });

/** Mutate the active tab in place, unless it is read-only. Returns extra top-level patch. */
function withActive(
  tabs: Tab[],
  activeId: string,
  fn: (t: Tab) => Partial<Tab>
): Tab[] | null {
  const i = tabs.findIndex((t) => t.id === activeId);
  if (i < 0 || tabs[i].readOnly) return null;
  const nt = [...tabs];
  nt[i] = { ...nt[i], ...fn(nt[i]) };
  return nt;
}

/** Target the main (working, editable) tab — creating it if it was somehow removed. */
function intoMain(tabs: Tab[], data: Partial<Tab>): { tabs: Tab[]; activeId: string } {
  const others = tabs.filter((t) => t.id !== MAIN);
  const prev = tabs.find((t) => t.id === MAIN) ?? emptyTab();
  return { tabs: [{ ...prev, ...data, id: MAIN, readOnly: false }, ...others], activeId: MAIN };
}

export const useDiagram = create<DiagramStore>()(
  persist(
    (set, get) => ({
      tabs: [emptyTab()],
      activeId: MAIN,
      selected: null,
      lang: "java",
      opts: { ctor: true, getters: true, tostring: false, equals: false, comments: true },
      relTool: "association",
      _idc: 1,

      select: (s) => set({ selected: s }),
      setLang: (l) => set({ lang: l }),
      toggleOpt: (k) => set((st) => ({ opts: { ...st.opts, [k]: !st.opts[k] } })),
      setRelTool: (t) => set({ relTool: t }),

      setNotes: (n) =>
        set((st) => {
          const tabs = withActive(st.tabs, st.activeId, () => ({ notes: n }));
          return tabs ? { tabs } : {};
        }),

      switchTab: (id) => set({ activeId: id, selected: null }),
      closeTab: (id) =>
        set((st) => {
          if (id === MAIN) return {};
          const tabs = st.tabs.filter((t) => t.id !== id);
          return { tabs, activeId: st.activeId === id ? MAIN : st.activeId };
        }),

      addClass: (stereotype, x, y) =>
        set((st) => {
          const c = newClass(stereotype, x, y, st.tabs.find((t) => t.id === st.activeId)?.classes.length ?? 0);
          const tabs = withActive(st.tabs, st.activeId, (t) => ({ classes: [...t.classes, c] }));
          return tabs ? { tabs, selected: { kind: "class", id: c.id }, _idc: idc } : {};
        }),
      updateClass: (id, patch) =>
        set((st) => {
          const tabs = withActive(st.tabs, st.activeId, (t) => ({ classes: t.classes.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));
          return tabs ? { tabs } : {};
        }),
      deleteClass: (id) =>
        set((st) => {
          const tabs = withActive(st.tabs, st.activeId, (t) => ({
            classes: t.classes.filter((c) => c.id !== id),
            rels: t.rels.filter((r) => r.from !== id && r.to !== id),
          }));
          return tabs ? { tabs, selected: st.selected?.id === id ? null : st.selected } : {};
        }),
      moveClass: (id, x, y) =>
        set((st) => {
          const tabs = withActive(st.tabs, st.activeId, (t) => ({ classes: t.classes.map((c) => (c.id === id ? { ...c, x, y } : c)) }));
          return tabs ? { tabs } : {};
        }),

      addRel: (from, to, type) =>
        set((st) => {
          const active = st.tabs.find((t) => t.id === st.activeId);
          if (!active || active.readOnly) return {};
          if (from === to && (type === "inheritance" || type === "realization")) return {};
          if (active.rels.some((r) => r.from === from && r.to === to && r.type === type)) return {};
          const r: Relationship = { id: nid("r"), from, to, type, label: "", role: "", srcMult: "", dstMult: "" };
          const tabs = withActive(st.tabs, st.activeId, (t) => ({ rels: [...t.rels, r] }));
          return tabs ? { tabs, selected: { kind: "rel", id: r.id }, _idc: idc } : {};
        }),
      updateRel: (id, patch) =>
        set((st) => {
          const tabs = withActive(st.tabs, st.activeId, (t) => ({ rels: t.rels.map((r) => (r.id === id ? { ...r, ...patch } : r)) }));
          return tabs ? { tabs } : {};
        }),
      deleteRel: (id) =>
        set((st) => {
          const tabs = withActive(st.tabs, st.activeId, (t) => ({ rels: t.rels.filter((r) => r.id !== id) }));
          return tabs ? { tabs, selected: st.selected?.id === id ? null : st.selected } : {};
        }),

      addSticky: (x, y) =>
        set((st) => {
          const s: Sticky = { id: nid("s"), x, y, w: 210, h: 150, text: "", color: "#fde047" };
          const tabs = withActive(st.tabs, st.activeId, (t) => ({ stickies: [...(t.stickies ?? []), s] }));
          return tabs ? { tabs, selected: null, _idc: idc } : {};
        }),
      updateSticky: (id, patch) =>
        set((st) => {
          const tabs = withActive(st.tabs, st.activeId, (t) => ({ stickies: (t.stickies ?? []).map((s) => (s.id === id ? { ...s, ...patch } : s)) }));
          return tabs ? { tabs } : {};
        }),
      deleteSticky: (id) =>
        set((st) => {
          const tabs = withActive(st.tabs, st.activeId, (t) => ({ stickies: (t.stickies ?? []).filter((s) => s.id !== id) }));
          return tabs ? { tabs } : {};
        }),
      moveSticky: (id, x, y) =>
        set((st) => {
          const tabs = withActive(st.tabs, st.activeId, (t) => ({ stickies: (t.stickies ?? []).map((s) => (s.id === id ? { ...s, x, y } : s)) }));
          return tabs ? { tabs } : {};
        }),

      loadProblem: (p) =>
        set((st) => {
          idc = 1;
          const d = buildModel(p, () => nid("c"));
          return { ...intoMain(st.tabs, { classes: d.classes, rels: d.rels, pkg: "", problemTitle: p.title, practice: null, notes: "", stickies: [] }), selected: null, _idc: idc };
        }),
      startPractice: (p) =>
        set((st) => {
          idc = 1;
          const ref = buildModel(p, () => nid("c"));
          return {
            ...intoMain(st.tabs, {
              classes: [],
              rels: [],
              pkg: "",
              problemTitle: p.title,
              practice: { id: p.id, title: p.title, statement: p.statement, reqs: p.reqs, ref, pcount: p.classes.length, rcount: p.rels.length },
              notes: "",
              stickies: [],
            }),
            selected: null,
            _idc: idc,
          };
        }),
      revealReference: () =>
        set((st) => {
          const main = st.tabs.find((t) => t.id === MAIN);
          const pr = main?.practice;
          if (!pr) return {};
          const cl: Diagram = JSON.parse(JSON.stringify(pr.ref));
          const id = "ref-" + tabc++;
          const tab: Tab = { id, label: pr.title + " — Reference", readOnly: true, classes: cl.classes, rels: cl.rels, pkg: "", problemTitle: pr.title, practice: null, notes: "", stickies: [] };
          return { tabs: [...st.tabs, tab], activeId: id, selected: null };
        }),
      exitPractice: () =>
        set((st) => {
          const tabs = withActive(st.tabs, st.activeId, () => ({ practice: null }));
          return tabs ? { tabs } : {};
        }),
      clear: () =>
        set((st) => {
          const tabs = withActive(st.tabs, st.activeId, () => ({ classes: [], rels: [] }));
          return tabs ? { tabs, selected: null } : {};
        }),
      loadDiagram: (d) =>
        set((st) => {
          // Re-key ids to avoid collisions with the running counter.
          const remap: Record<string, string> = {};
          const classes = d.classes.map((c) => { const nidv = nid("c"); remap[c.id] = nidv; return { ...c, id: nidv }; });
          const rels = d.rels.map((r) => ({ ...r, id: nid("r"), from: remap[r.from] ?? r.from, to: remap[r.to] ?? r.to }));
          const label = d.label || d.problemTitle || "Imported design";
          return { ...intoMain(st.tabs, { classes, rels, pkg: d.pkg ?? "", problemTitle: d.problemTitle ?? "", practice: null, label, notes: "", stickies: [] }), selected: null, _idc: idc };
        }),
    }),
    {
      name: "classforge",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (s) => ({ tabs: s.tabs, activeId: s.activeId, lang: s.lang, opts: s.opts, _idc: s._idc }),
      // Normalize persisted tabs so fields added in newer versions (e.g. notes) are never undefined.
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<DiagramStore>;
        const tabs = (p.tabs ?? current.tabs).map((t) => ({
          ...t,
          notes: t.notes ?? "",
          pkg: t.pkg ?? "",
          problemTitle: t.problemTitle ?? "",
          practice: t.practice ?? null,
          stickies: t.stickies ?? [],
        }));
        return { ...current, ...p, tabs, activeId: p.activeId ?? current.activeId };
      },
      onRehydrateStorage: () => (state) => {
        if (state?._idc && state._idc > idc) idc = state._idc;
      },
    }
  )
);

/** Reactively select from the active tab's data. */
export function useActive<T>(sel: (t: Tab) => T): T {
  return useDiagram((s) => sel(s.tabs.find((x) => x.id === s.activeId) ?? s.tabs[0]));
}

/** Non-reactive access to the active tab (for exports / event handlers). */
export const getActiveTab = (): Tab => {
  const s = useDiagram.getState();
  return s.tabs.find((t) => t.id === s.activeId) ?? s.tabs[0];
};
