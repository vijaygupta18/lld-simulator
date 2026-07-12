// Diagram validation — faithful port of ClassForge's validate().
// Pure: reads only the passed Diagram, no DOM / localStorage.

import type {
  Diagram,
  ClassModel,
  Relationship,
  Issue,
} from "@/types/model";

export const isIdent = (s: string): boolean => /^[A-Za-z_]\w*$/.test(s || "");

interface ParentEdge {
  p: ClassModel;
  type: Relationship["type"];
}

export function validate(d: Diagram): Issue[] {
  const cById = (id: string): ClassModel | undefined =>
    d.classes.find((c: ClassModel) => c.id === id);

  const p: Issue[] = [];
  const names: Record<string, number> = {};

  for (const c of d.classes) {
    const nm = c.name || "";
    if (!nm.trim())
      p.push({ severity: "error", classId: c.id, where: "(unnamed)", msg: "Class has no name." });
    else if (!isIdent(nm))
      p.push({ severity: "error", classId: c.id, where: nm, msg: '"' + nm + '" is not a valid identifier.' });
    names[nm] = (names[nm] || 0) + 1;

    const seen: Record<string, number> = {};
    for (const a of c.attrs) {
      if (!a.name || !a.name.trim())
        p.push({ severity: "error", classId: c.id, where: nm, msg: "Attribute with no name." });
      else {
        if (seen[a.name])
          p.push({ severity: "warn", classId: c.id, where: nm, msg: 'Duplicate attribute "' + a.name + '".' });
        seen[a.name] = 1;
        if (!isIdent(a.name))
          p.push({ severity: "warn", classId: c.id, where: nm, msg: 'Attribute "' + a.name + '" is not a valid identifier.' });
      }
      if (!a.type || !a.type.trim())
        p.push({ severity: "warn", classId: c.id, where: nm, msg: 'Attribute "' + (a.name || "?") + '" has no type.' });
    }

    for (const m of c.methods) {
      if (!m.name || !m.name.trim())
        p.push({ severity: "error", classId: c.id, where: nm, msg: "Method with no name." });
      else if (!isIdent(m.name))
        p.push({ severity: "warn", classId: c.id, where: nm, msg: 'Method "' + m.name + '" is not a valid identifier.' });
      if (m.abstract && c.stereotype === "class")
        p.push({ severity: "warn", classId: c.id, where: nm, msg: 'Abstract method "' + m.name + '" needs an abstract class.' });
    }

    if (c.stereotype === "interface" && c.attrs.some((a) => !a.static))
      p.push({ severity: "warn", classId: c.id, where: nm, msg: "Interface has instance fields (only constants allowed)." });
    if (c.stereotype === "enum" && !c.enumVals.length)
      p.push({ severity: "warn", classId: c.id, where: nm, msg: "Enum has no constants." });
    if (c.stereotype === "enum") {
      const ev: Record<string, number> = {};
      c.enumVals.forEach((v: string) => {
        if (ev[v])
          p.push({ severity: "warn", classId: c.id, where: nm, msg: 'Duplicate enum constant "' + v + '".' });
        ev[v] = 1;
      });
    }
    if (c.stereotype === "record" && !c.attrs.length)
      p.push({ severity: "warn", classId: c.id, where: nm, msg: "Record has no components (attributes)." });
  }

  for (const nm in names)
    if (names[nm] > 1 && nm.trim())
      p.push({ severity: "error", where: nm, msg: 'Duplicate class name "' + nm + '" (' + names[nm] + "×)." });

  const parents: Record<string, ParentEdge[]> = {};
  for (const r of d.rels) {
    const a = cById(r.from),
      b = cById(r.to);
    if (!a || !b) continue;
    if (r.type === "inheritance" || r.type === "realization")
      (parents[a.id] = parents[a.id] || []).push({ p: b, type: r.type });
    if (r.type === "realization" && b.stereotype !== "interface")
      p.push({ severity: "warn", classId: b.id, where: b.name, msg: '"' + a.name + '" realizes "' + b.name + '" which is not an interface.' });
    if (r.type === "inheritance" && (b.stereotype === "enum" || b.stereotype === "record"))
      p.push({ severity: "error", classId: a.id, where: a.name, msg: '"' + a.name + '" cannot extend ' + b.stereotype + ' "' + b.name + '".' });
  }

  for (const cid in parents) {
    const c = cById(cid);
    const concrete = parents[cid].filter((x: ParentEdge) => x.type === "inheritance" && x.p.stereotype !== "interface");
    if (concrete.length > 1)
      p.push({ severity: "error", classId: cid, where: c ? c.name : "?", msg: '"' + (c ? c.name : "?") + '" extends ' + concrete.length + " concrete classes (Java allows one)." });
  }

  const visit = (id: string, stack: string[]): void => {
    if (stack.includes(id)) {
      const c = cById(id);
      p.push({ severity: "error", classId: id, where: c ? c.name : "?", msg: 'Inheritance cycle at "' + (c ? c.name : "?") + '".' });
      return;
    }
    (parents[id] || []).forEach((x: ParentEdge) => visit(x.p.id, stack.concat(id)));
  };
  Object.keys(parents).forEach((id: string) => visit(id, []));

  const seenMsg: Record<string, number> = {};
  return p.filter((x: Issue) => {
    const k = x.severity + x.msg;
    if (seenMsg[k]) return false;
    seenMsg[k] = 1;
    return true;
  });
}
