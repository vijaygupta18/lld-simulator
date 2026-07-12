"use client";

import { Plus, Trash2, X, ArrowLeftRight } from "lucide-react";
import { useDiagram, useActive } from "@/store/diagramStore";
import type {
  ClassModel,
  Relationship,
  Attribute,
  Method,
  Stereotype,
  Visibility,
  RelType,
} from "@/types/model";

const VIS: Visibility[] = ["+", "-", "#", "~"];
const MULTS = ["", "1", "0..1", "1..*", "0..*", "*", "2..*"];

const inputCls =
  "h-8 w-full min-w-0 rounded-md border border-zinc-700 bg-zinc-900 px-2 text-[12.5px] text-zinc-100 outline-none focus:border-cyan-500";

export function Inspector() {
  const selected = useDiagram((s) => s.selected);
  const classes = useActive((t) => t.classes);
  const rels = useActive((t) => t.rels);

  if (!selected) {
    return (
      <div className="px-6 py-16 text-center text-[13px] leading-relaxed text-zinc-500">
        Select a class or arrow to edit it.
        <br />
        Drag a kind from the left palette to add one.
      </div>
    );
  }
  if (selected.kind === "rel") {
    const r = rels.find((x) => x.id === selected.id);
    return r ? <RelInspector rel={r} /> : null;
  }
  const c = classes.find((x) => x.id === selected.id);
  return c ? <ClassInspector c={c} /> : null;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">{label}</label>
      {children}
    </div>
  );
}

function ClassInspector({ c }: { c: ClassModel }) {
  const update = useDiagram((s) => s.updateClass);
  const del = useDiagram((s) => s.deleteClass);

  const setAttr = (i: number, patch: Partial<Attribute>) =>
    update(c.id, { attrs: c.attrs.map((a, j) => (j === i ? { ...a, ...patch } : a)) });
  const setMethod = (i: number, patch: Partial<Method>) =>
    update(c.id, { methods: c.methods.map((m, j) => (j === i ? { ...m, ...patch } : m)) });

  return (
    <div className="flex flex-col gap-4 p-4">
      <div className="grid grid-cols-2 gap-2.5">
        <Field label="Name">
          <input className={inputCls} value={c.name} onChange={(e) => update(c.id, { name: e.target.value })} />
        </Field>
        <Field label="Kind">
          <select
            className={inputCls}
            value={c.stereotype}
            onChange={(e) => update(c.id, { stereotype: e.target.value as Stereotype })}
          >
            <option value="class">Class</option>
            <option value="abstract">Abstract</option>
            <option value="interface">Interface</option>
            <option value="enum">Enum</option>
            <option value="record">Record</option>
          </select>
        </Field>
      </div>

      {c.stereotype !== "enum" && (
        <Field label="Type parameters (generics)">
          <input
            className={inputCls}
            placeholder="e.g. T  or  K, V"
            value={c.generics}
            onChange={(e) => update(c.id, { generics: e.target.value })}
          />
        </Field>
      )}

      {c.stereotype === "enum" && (
        <Section title="Enum constants" onAdd={() => update(c.id, { enumVals: [...c.enumVals, "VALUE_" + c.enumVals.length] })}>
          {c.enumVals.map((v, i) => (
            <div key={i} className="flex gap-1.5">
              <input
                className={`${inputCls} font-mono`}
                value={v}
                onChange={(e) => update(c.id, { enumVals: c.enumVals.map((x, j) => (j === i ? e.target.value : x)) })}
              />
              <IconBtn onClick={() => update(c.id, { enumVals: c.enumVals.filter((_, j) => j !== i) })}>
                <X className="size-4" />
              </IconBtn>
            </div>
          ))}
        </Section>
      )}

      {c.stereotype !== "enum" && (
        <Section
          title="Attributes"
          onAdd={() => update(c.id, { attrs: [...c.attrs, { vis: "-", name: "field", type: "String", def: "", static: false, final: false }] })}
        >
          {c.attrs.map((a, i) => (
            <div key={i} className="flex flex-col gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/60 p-2.5">
              <div className="flex items-center gap-1.5">
                <VisSelect value={a.vis} onChange={(v) => setAttr(i, { vis: v })} />
                <input className={`${inputCls} min-w-0 flex-1 font-mono`} placeholder="name" value={a.name} onChange={(e) => setAttr(i, { name: e.target.value })} />
                <IconBtn onClick={() => update(c.id, { attrs: c.attrs.filter((_, j) => j !== i) })}>
                  <X className="size-4" />
                </IconBtn>
              </div>
              <div className="flex items-center gap-1.5">
                <input className={`${inputCls} min-w-0 flex-1 font-mono`} placeholder="type (String, int, List…)" value={a.type} onChange={(e) => setAttr(i, { type: e.target.value })} />
                <input className={`${inputCls} w-24 shrink-0 font-mono`} placeholder="= default" value={a.def} onChange={(e) => setAttr(i, { def: e.target.value })} />
              </div>
              <div className="flex items-center gap-1.5">
                <Chip active={a.static} onClick={() => setAttr(i, { static: !a.static })} title="static">S</Chip>
                <span className="mr-1.5 text-[11px] text-zinc-500">static</span>
                <Chip active={a.final} onClick={() => setAttr(i, { final: !a.final })} title="final">F</Chip>
                <span className="text-[11px] text-zinc-500">final</span>
              </div>
            </div>
          ))}
        </Section>
      )}

      <Section
        title="Methods"
        onAdd={() => update(c.id, { methods: [...c.methods, { vis: "+", name: "method", params: "", ret: "void", static: false, abstract: false }] })}
      >
        {c.methods.map((m, i) => (
          <div key={i} className="flex flex-col gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/60 p-2.5">
            <div className="flex items-center gap-1.5">
              <VisSelect value={m.vis} onChange={(v) => setMethod(i, { vis: v })} />
              <input className={`${inputCls} min-w-0 flex-1 font-mono`} placeholder="method name" value={m.name} onChange={(e) => setMethod(i, { name: e.target.value })} />
              <IconBtn onClick={() => update(c.id, { methods: c.methods.filter((_, j) => j !== i) })}>
                <X className="size-4" />
              </IconBtn>
            </div>
            <input className={`${inputCls} font-mono`} placeholder="parameters — e.g. int id, String name" value={m.params} onChange={(e) => setMethod(i, { params: e.target.value })} />
            <div className="flex items-center gap-1.5">
              <span className="shrink-0 text-[11px] font-medium text-zinc-500">returns</span>
              <input className={`${inputCls} min-w-0 flex-1 font-mono`} placeholder="void" value={m.ret} onChange={(e) => setMethod(i, { ret: e.target.value })} />
              <Chip active={m.static} onClick={() => setMethod(i, { static: !m.static, abstract: false })} title="static">S</Chip>
              <Chip active={m.abstract} onClick={() => setMethod(i, { abstract: !m.abstract, static: false })} title="abstract">A</Chip>
            </div>
          </div>
        ))}
      </Section>

      <Field label="Note / doc comment">
        <textarea
          className="min-h-[52px] w-full rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-[12.5px] text-zinc-100 outline-none focus:border-cyan-500"
          value={c.note}
          onChange={(e) => update(c.id, { note: e.target.value })}
        />
      </Field>

      <button
        onClick={() => del(c.id)}
        className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-red-500/50 text-[13px] font-semibold text-red-400 transition hover:bg-red-500 hover:text-white"
      >
        <Trash2 className="size-4" /> Delete class
      </button>
    </div>
  );
}

function RelInspector({ rel }: { rel: Relationship }) {
  const update = useDiagram((s) => s.updateRel);
  const del = useDiagram((s) => s.deleteRel);
  const classes = useActive((t) => t.classes);
  const a = classes.find((c) => c.id === rel.from);
  const b = classes.find((c) => c.id === rel.to);
  const hasMult = ["composition", "aggregation", "association"].includes(rel.type);

  return (
    <div className="flex flex-col gap-4 p-4">
      <Field label="Relationship">
        <select className={inputCls} value={rel.type} onChange={(e) => update(rel.id, { type: e.target.value as RelType })}>
          <option value="inheritance">Inherit (extends)</option>
          <option value="realization">Realize (implements)</option>
          <option value="composition">Compose (owns)</option>
          <option value="aggregation">Aggregate (has)</option>
          <option value="association">Associate (uses)</option>
          <option value="dependency">Depend</option>
        </select>
      </Field>

      <div className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2.5 font-mono text-[13px] text-zinc-200">
        <b>{a?.name ?? "?"}</b> <span className="text-zinc-500">→</span> <b>{b?.name ?? "?"}</b>
      </div>

      {hasMult && (
        <>
          <div className="grid grid-cols-2 gap-2.5">
            <Field label={`${a?.name ?? "src"} mult.`}>
              <select className={inputCls} value={rel.srcMult} onChange={(e) => update(rel.id, { srcMult: e.target.value })}>
                {MULTS.map((m) => (
                  <option key={m} value={m}>{m || "—"}</option>
                ))}
              </select>
            </Field>
            <Field label={`${b?.name ?? "dst"} mult.`}>
              <select className={inputCls} value={rel.dstMult} onChange={(e) => update(rel.id, { dstMult: e.target.value })}>
                {MULTS.map((m) => (
                  <option key={m} value={m}>{m || "—"}</option>
                ))}
              </select>
            </Field>
          </div>
          <Field label={`Field name (role) on ${a?.name ?? "src"}`}>
            <input className={`${inputCls} font-mono`} value={rel.role} onChange={(e) => update(rel.id, { role: e.target.value })} />
          </Field>
        </>
      )}

      <Field label="Label">
        <input className={inputCls} value={rel.label} onChange={(e) => update(rel.id, { label: e.target.value })} />
      </Field>

      <button
        onClick={() => update(rel.id, { from: rel.to, to: rel.from, srcMult: rel.dstMult, dstMult: rel.srcMult })}
        className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 text-[13px] font-medium text-zinc-200 hover:bg-zinc-800"
      >
        <ArrowLeftRight className="size-4" /> Reverse direction
      </button>
      <button
        onClick={() => del(rel.id)}
        className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-red-500/50 text-[13px] font-semibold text-red-400 transition hover:bg-red-500 hover:text-white"
      >
        <Trash2 className="size-4" /> Delete relationship
      </button>
    </div>
  );
}

function Section({ title, onAdd, children }: { title: string; onAdd: () => void; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="text-[11px] font-bold uppercase tracking-wide text-zinc-500">{title}</div>
      {children}
      <button
        onClick={onAdd}
        className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-dashed border-zinc-700 text-[12px] font-semibold text-zinc-400 transition hover:border-cyan-500 hover:text-cyan-400"
      >
        <Plus className="size-3.5" /> {title === "Enum constants" ? "constant" : title === "Methods" ? "method" : "attribute"}
      </button>
    </div>
  );
}

function VisSelect({ value, onChange }: { value: Visibility; onChange: (v: Visibility) => void }) {
  return (
    <select
      title="visibility"
      value={value}
      onChange={(e) => onChange(e.target.value as Visibility)}
      className="h-8 w-9 shrink-0 cursor-pointer appearance-none rounded-md border border-zinc-700 bg-zinc-900 text-center text-[13px] font-bold leading-none text-zinc-200 outline-none focus:border-cyan-500"
    >
      {VIS.map((v) => (
        <option key={v} value={v}>{v}</option>
      ))}
    </select>
  );
}

function Chip({ active, onClick, title, children }: { active: boolean; onClick: () => void; title?: string; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={`h-8 w-8 shrink-0 rounded-md border text-[11px] font-extrabold transition ${active ? "border-cyan-500 bg-cyan-600 text-white" : "border-zinc-700 bg-zinc-900 text-zinc-400"}`}
    >
      {children}
    </button>
  );
}

function IconBtn({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-zinc-700 bg-zinc-900 text-zinc-400 transition hover:border-red-500 hover:text-red-400">
      {children}
    </button>
  );
}
