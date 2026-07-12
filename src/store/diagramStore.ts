"use client";

import { create } from "zustand";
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

let counter = 1;
const nid = (p: string) => p + counter++;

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

interface DiagramStore {
  classes: ClassModel[];
  rels: Relationship[];
  pkg: string;
  selected: Selection | null;
  lang: Lang;
  opts: CodeGenOptions;
  practice: PracticeState | null;
  problemTitle: string;
  relTool: RelType;

  select: (s: Selection | null) => void;
  setLang: (l: Lang) => void;
  toggleOpt: (k: keyof CodeGenOptions) => void;
  setRelTool: (t: RelType) => void;

  addClass: (stereotype: Stereotype, x: number, y: number) => void;
  updateClass: (id: string, patch: Partial<ClassModel>) => void;
  deleteClass: (id: string) => void;
  moveClass: (id: string, x: number, y: number) => void;

  addRel: (from: string, to: string, type: RelType) => void;
  updateRel: (id: string, patch: Partial<Relationship>) => void;
  deleteRel: (id: string) => void;

  loadProblem: (p: Problem) => void;
  startPractice: (p: Problem) => void;
  revealReference: () => void;
  exitPractice: () => void;
  clear: () => void;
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

export const useDiagram = create<DiagramStore>((set, get) => ({
  classes: [],
  rels: [],
  pkg: "",
  selected: null,
  lang: "java",
  opts: { ctor: true, getters: true, tostring: false, equals: false, comments: true },
  practice: null,
  problemTitle: "",
  relTool: "association",

  select: (s) => set({ selected: s }),
  setLang: (l) => set({ lang: l }),
  toggleOpt: (k) => set((st) => ({ opts: { ...st.opts, [k]: !st.opts[k] } })),
  setRelTool: (t) => set({ relTool: t }),

  addClass: (stereotype, x, y) =>
    set((st) => {
      const c = newClass(stereotype, x, y, st.classes.length);
      return { classes: [...st.classes, c], selected: { kind: "class", id: c.id } };
    }),
  updateClass: (id, patch) =>
    set((st) => ({ classes: st.classes.map((c) => (c.id === id ? { ...c, ...patch } : c)) })),
  deleteClass: (id) =>
    set((st) => ({
      classes: st.classes.filter((c) => c.id !== id),
      rels: st.rels.filter((r) => r.from !== id && r.to !== id),
      selected: st.selected?.id === id ? null : st.selected,
    })),
  moveClass: (id, x, y) =>
    set((st) => ({ classes: st.classes.map((c) => (c.id === id ? { ...c, x, y } : c)) })),

  addRel: (from, to, type) =>
    set((st) => {
      if (from === to && (type === "inheritance" || type === "realization")) return st;
      if (st.rels.some((r) => r.from === from && r.to === to && r.type === type)) return st;
      const r: Relationship = { id: nid("r"), from, to, type, label: "", role: "", srcMult: "", dstMult: "" };
      return { rels: [...st.rels, r], selected: { kind: "rel", id: r.id } };
    }),
  updateRel: (id, patch) =>
    set((st) => ({ rels: st.rels.map((r) => (r.id === id ? { ...r, ...patch } : r)) })),
  deleteRel: (id) =>
    set((st) => ({
      rels: st.rels.filter((r) => r.id !== id),
      selected: st.selected?.id === id ? null : st.selected,
    })),

  loadProblem: (p) => {
    counter = 1;
    const d = buildModel(p, () => nid("c"));
    set({ classes: d.classes, rels: d.rels, pkg: "", selected: null, practice: null, problemTitle: p.title });
  },
  startPractice: (p) => {
    counter = 1;
    const ref = buildModel(p, () => nid("c"));
    set({
      classes: [],
      rels: [],
      pkg: "",
      selected: null,
      problemTitle: p.title,
      practice: {
        id: p.id,
        title: p.title,
        statement: p.statement,
        reqs: p.reqs,
        ref,
        pcount: p.classes.length,
        rcount: p.rels.length,
      },
    });
  },
  revealReference: () => {
    const pr = get().practice;
    if (!pr) return;
    const cl: Diagram = JSON.parse(JSON.stringify(pr.ref));
    set({ classes: cl.classes, rels: cl.rels, practice: null, selected: null });
  },
  exitPractice: () => set({ practice: null }),
  clear: () => set({ classes: [], rels: [], selected: null }),
}));
