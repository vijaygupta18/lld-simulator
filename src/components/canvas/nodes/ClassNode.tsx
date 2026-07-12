"use client";

import { memo } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import type { ClassModel, Attribute, Method } from "@/types/model";

const STEREO: Record<string, string> = {
  class: "",
  abstract: "«abstract»",
  interface: "«interface»",
  enum: "«enumeration»",
  record: "«record»",
};

const KIND_COLOR: Record<string, string> = {
  class: "text-zinc-400",
  abstract: "text-amber-400",
  interface: "text-cyan-400",
  enum: "text-teal-400",
  record: "text-emerald-400",
};

function attrLine(a: Attribute) {
  return (
    <div className="whitespace-nowrap">
      <span className="text-zinc-500">{a.vis}</span>{" "}
      <span className={a.static ? "underline" : ""}>{a.name || "?"}</span>
      <span className="text-zinc-500">: {a.type || "?"}</span>
      {a.def ? <span className="text-zinc-500"> = {a.def}</span> : null}
    </div>
  );
}

function methodLine(m: Method) {
  return (
    <div className="whitespace-nowrap">
      <span className="text-zinc-500">{m.vis}</span>{" "}
      <span className={`${m.static ? "underline" : ""} ${m.abstract ? "italic" : ""}`}>{m.name || "?"}</span>
      <span className="text-zinc-500">
        ({m.params}): {m.ret || "void"}
      </span>
    </div>
  );
}

const HANDLE_STYLE = { width: 9, height: 9, background: "var(--color-cyan-500)", border: "1.5px solid var(--z-950)" };

export const ClassNode = memo(function ClassNode({ data, selected }: NodeProps) {
  const c = data as unknown as ClassModel;
  const stereo = STEREO[c.stereotype];
  return (
    <div
      className={`min-w-[176px] max-w-[300px] overflow-hidden rounded-xl border bg-zinc-900 font-mono text-[11.5px] shadow-lg transition-colors ${
        selected ? "border-cyan-500 ring-2 ring-cyan-500/30" : "border-zinc-700 hover:border-zinc-600"
      }`}
    >
      <Handle type="source" position={Position.Top} id="t" style={HANDLE_STYLE} />
      <Handle type="source" position={Position.Right} id="r" style={HANDLE_STYLE} />
      <Handle type="source" position={Position.Bottom} id="b" style={HANDLE_STYLE} />
      <Handle type="source" position={Position.Left} id="l" style={HANDLE_STYLE} />

      <div className="border-b border-zinc-700/70 bg-zinc-800/60 px-3 py-2 text-center">
        {stereo ? <div className={`text-[10px] font-semibold ${KIND_COLOR[c.stereotype]}`}>{stereo}</div> : null}
        <div className={`text-[13px] font-bold tracking-tight text-zinc-100 ${c.stereotype === "abstract" ? "italic" : ""}`}>
          {c.name || "Unnamed"}
          {c.generics ? <span className="font-medium text-zinc-400">{`<${c.generics}>`}</span> : null}
        </div>
      </div>

      {c.stereotype === "enum" ? (
        <div className="px-3 py-1.5 leading-relaxed">
          {c.enumVals.length ? (
            c.enumVals.map((v, i) => <div key={i} className="font-semibold text-zinc-200">{v}</div>)
          ) : (
            <div className="italic text-zinc-600">no values</div>
          )}
        </div>
      ) : (
        <div className="border-b border-zinc-700/70 px-3 py-1.5 leading-relaxed text-zinc-200">
          {c.attrs.length ? c.attrs.map((a, i) => <div key={i}>{attrLine(a)}</div>) : <div className="italic text-zinc-600">no attributes</div>}
        </div>
      )}

      {c.stereotype !== "enum" && (
        <div className="px-3 py-1.5 leading-relaxed text-zinc-200">
          {c.ctors.map((k, i) => (
            <div key={"k" + i} className="whitespace-nowrap">
              <span className="text-zinc-500">{k.vis}</span> {c.name}({k.params})
            </div>
          ))}
          {c.methods.length ? (
            c.methods.map((m, i) => <div key={i}>{methodLine(m)}</div>)
          ) : c.ctors.length ? null : (
            <div className="italic text-zinc-600">no operations</div>
          )}
        </div>
      )}
    </div>
  );
});
