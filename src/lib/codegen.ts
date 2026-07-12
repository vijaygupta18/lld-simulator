// Pure code-generation module: turns an LLD class diagram into Java / Python /
// TypeScript / C# source. Ported faithfully from the ClassForge single-file app.
// No DOM, no localStorage — deterministic string output only.

import type {
  Attribute,
  ClassModel,
  CodeGenOptions,
  Diagram,
  Lang,
  Method,
  Relationship,
  RelType,
  Visibility,
} from "@/types/model";

// An intermediate "field" used by the generators — either a real attribute or a
// synthesized relationship field. `base` is the (unmapped) type name.
interface GenField {
  vis: Visibility;
  name: string;
  base: string;
  many: boolean;
  static: boolean;
  final: boolean;
  def: string;
}

// Minimal shape the language type-mappers need. GenField satisfies it, and a
// bare `{ base, many }` (e.g. a method return type) does too.
interface TypeRef {
  base: string;
  many: boolean;
}

// ---------- generic helpers (pure, no diagram/opts) ----------
const lower = (s: string): string => (s ? s[0].toLowerCase() + s.slice(1) : "obj");
const cap = (s: string): string => (s ? s[0].toUpperCase() + s.slice(1) : s);

// ---- C++ helpers ----
const cppMap: Record<string, string> = {
  String: "std::string", string: "std::string", int: "int", Integer: "int", long: "long", Long: "long",
  short: "short", byte: "char", double: "double", Double: "double", float: "float", Float: "float",
  boolean: "bool", Boolean: "bool", void: "void", char: "char", Object: "std::any", List: "std::vector",
  Map: "std::map", Set: "std::set",
};
const cppB = (t: string): string => cppMap[t] || t || "auto";
const cppT = (f: GenField): string => (f.many ? "std::vector<" + cppB(f.base) + ">" : cppB(f.base));
function cppParams(raw: string): string {
  if (!raw || !raw.trim()) return "";
  return raw
    .split(",")
    .map((p) => {
      const t = p.trim().split(/\s+/);
      return t.length >= 2 ? cppB(t.slice(0, -1).join(" ")) + " " + t[t.length - 1] : cppB(t[0]);
    })
    .join(", ");
}

// ---- JavaScript helpers ----
const jsName = (f: GenField): string => (f.vis === "-" ? "#" + f.name : f.vis === "#" ? "_" + f.name : f.name);
function jsDefault(f: GenField): string {
  if (f.many) return "[]";
  const t = f.base;
  if (["int", "long", "double", "float", "Integer", "Long", "Double", "Float", "short", "byte"].includes(t)) return "0";
  if (t === "boolean" || t === "Boolean") return "false";
  if (t === "String" || t === "string" || t === "char") return '""';
  return "null";
}
const jsRetDefault = (t: string): string => {
  if (["int", "long", "double", "float", "Integer", "Long", "Double", "Float"].includes(t)) return "0";
  if (t === "boolean" || t === "Boolean") return "false";
  if (t === "String" || t === "string") return '""';
  return "null";
};
function paramNames(raw: string): string {
  if (!raw || !raw.trim()) return "";
  return raw
    .split(",")
    .map((p) => p.trim().split(/\s+/).pop() as string)
    .filter(Boolean)
    .join(", ");
}

function isMany(m: string): boolean {
  if (!m) return false;
  if (m.indexOf("*") >= 0) return true;
  const up = m.indexOf("..") >= 0 ? m.split("..")[1] : m;
  const n = parseInt(up, 10);
  return !isNaN(n) && n > 1;
}

const plural = (s: string): string =>
  /[sxz]$/.test(s) || /(ch|sh)$/.test(s)
    ? s + "es"
    : /[^aeiou]y$/.test(s)
    ? s.slice(0, -1) + "ies"
    : s + "s";

// ---- JAVA type map & helpers ----
const jType = (f: TypeRef): string => (f.many ? "List<" + f.base + ">" : f.base || "Object");

function ctorLines2(c: ClassModel): string[] {
  const out: string[] = [];
  for (const k of c.ctors) {
    const mod = k.vis === "+" ? "public" : k.vis === "#" ? "protected" : k.vis === "-" ? "private" : "";
    out.push("    " + (mod ? mod + " " : "") + c.name + "(" + (k.params || "") + ") {\n        // TODO\n    }");
  }
  return out;
}

function defJava(t: string): string {
  if (["int", "long", "short", "byte", "double", "float"].includes(t)) return "0";
  if (t === "boolean") return "false";
  if (t === "char") return "'\\0'";
  return "null";
}

// ---- PYTHON type map & helpers ----
const pyMap: Record<string, string> = {
  String: "str", string: "str", int: "int", Integer: "int", long: "int", Long: "int",
  double: "float", Double: "float", float: "float", boolean: "bool", Boolean: "bool",
  void: "None", char: "str", Object: "object", List: "list", Map: "dict", Set: "set",
};
// Split "User, Map<A, B>" on top-level commas only (respecting nested <>).
function splitGenerics(s: string): string[] {
  const out: string[] = [];
  let depth = 0, cur = "";
  for (const ch of s) {
    if (ch === "<") depth++;
    else if (ch === ">") depth--;
    if (ch === "," && depth === 0) { out.push(cur); cur = ""; } else cur += ch;
  }
  if (cur.trim()) out.push(cur);
  return out;
}
const pyBaseMap: Record<string, string> = {
  List: "list", ArrayList: "list", Collection: "list", Queue: "list", Deque: "list",
  Set: "set", HashSet: "set", Map: "dict", HashMap: "dict", TreeMap: "dict", Optional: "Optional",
};
// Recursively map a (possibly generic) Java type string to Python: List<Book> -> list[Book].
function pyTypeStr(t: string): string {
  t = (t || "").trim();
  if (!t) return "object";
  const m = t.match(/^(\w+)\s*<(.+)>$/);
  if (m) {
    const base = pyBaseMap[m[1]] || pyMap[m[1]] || m[1];
    const args = splitGenerics(m[2]).map((a) => pyTypeStr(a.trim())).join(", ");
    return base + "[" + args + "]";
  }
  return pyMap[t] || t;
}
const pyT = (f: TypeRef): string => {
  const b = pyTypeStr(f.base);
  return f.many ? "list[" + b + "]" : b;
};
function pyName(f: GenField): string {
  return f.vis === "-" ? "_" + f.name : f.vis === "#" ? "_" + f.name : f.name;
}
function pyDefault(f: GenField): string {
  if (f.many) return "[]";
  const t = pyMap[f.base] || "";
  if (t === "int") return "0";
  if (t === "float") return "0.0";
  if (t === "bool") return "False";
  if (t === "str") return '""';
  return "None";
}
const PY_KEYWORDS = new Set([
  "from", "class", "def", "import", "lambda", "global", "nonlocal", "pass", "return", "is", "in",
  "and", "or", "not", "None", "True", "False", "del", "elif", "else", "except", "finally", "for",
  "if", "while", "with", "yield", "raise", "try", "assert", "break", "continue", "as", "async", "await",
]);
const pySafe = (n: string): string => (PY_KEYWORDS.has(n) ? n + "_" : n);
function pyParams(raw: string): string {
  if (!raw || !raw.trim()) return "";
  return raw
    .split(",")
    .map((p) => {
      const t = p.trim().split(/\s+/);
      return t.length >= 2 ? pySafe(t[t.length - 1]) + ": " + pyTypeStr(t.slice(0, -1).join(" ")) : pySafe(t[0]);
    })
    .join(", ");
}

// ---- TYPESCRIPT type map & helpers ----
const tsMap: Record<string, string> = {
  String: "string", string: "string", int: "number", Integer: "number", long: "number",
  double: "number", float: "number", Double: "number", boolean: "boolean", Boolean: "boolean",
  void: "void", char: "string", Object: "any", List: "Array", Map: "Map", Set: "Set",
};
const tsB = (t: string): string => tsMap[t] || t || "any";
const tsT = (f: TypeRef): string => (f.many ? tsB(f.base) + "[]" : tsB(f.base));
const tsVis: Record<Visibility, string> = { "+": "public", "-": "private", "#": "protected", "~": "public" };
function tsParams(raw: string): string {
  if (!raw || !raw.trim()) return "";
  return raw
    .split(",")
    .map((p) => {
      const t = p.trim().split(/\s+/);
      return t.length >= 2 ? t[t.length - 1] + ": " + tsB(t.slice(0, -1).join(" ")) : t[0] + ": any";
    })
    .join(", ");
}
function tsDef(t: string): string {
  const b = tsB(t);
  if (b === "number") return "0";
  if (b === "boolean") return "false";
  if (b === "string") return '""';
  return "null";
}

// ---- C# type map & helpers ----
const csMap: Record<string, string> = {
  String: "string", string: "string", int: "int", Integer: "int", long: "long",
  double: "double", float: "float", Double: "double", boolean: "bool", Boolean: "bool",
  void: "void", char: "char", Object: "object", List: "List", Map: "Dictionary", Set: "HashSet",
};
const csB = (t: string): string => csMap[t] || t || "object";
const csT = (f: TypeRef): string => (f.many ? "List<" + csB(f.base) + ">" : csB(f.base));
const csVis: Record<Visibility, string> = { "+": "public", "-": "private", "#": "protected", "~": "internal" };
function csParams(raw: string): string {
  if (!raw || !raw.trim()) return "";
  return raw
    .split(",")
    .map((p) => {
      const t = p.trim().split(/\s+/);
      return t.length >= 2 ? csB(t.slice(0, -1).join(" ")) + " " + t[t.length - 1] : "object " + t[0];
    })
    .join(", ");
}
function csDef(t: string): string {
  const b = csB(t);
  if (["int", "long", "double", "float"].includes(b)) return "0";
  if (b === "bool") return "false";
  if (b === "string") return '""';
  return "default";
}

/**
 * Generate source code for the whole diagram in the requested language.
 * Returns a placeholder comment when there are no classes.
 */
export function generate(d: Diagram, lang: Lang, opts: CodeGenOptions): string {
  if (d.classes.length === 0) return "// Add a class to generate code.";

  const cById = (id: string): ClassModel | undefined => d.classes.find((c) => c.id === id);

  // Parents reached via inheritance/realization edges.
  const parentsOf = (c: ClassModel): { target: ClassModel; type: RelType }[] =>
    d.rels
      .filter((r: Relationship) => r.from === c.id && (r.type === "inheritance" || r.type === "realization"))
      .map((r: Relationship) => ({ target: cById(r.to), type: r.type }))
      .filter((x): x is { target: ClassModel; type: RelType } => x.target !== undefined);

  // Fields synthesized from composition/aggregation/association edges.
  const relFields = (c: ClassModel): GenField[] =>
    d.rels
      .filter(
        (r: Relationship) =>
          r.from === c.id && ["composition", "aggregation", "association"].includes(r.type)
      )
      .map((r: Relationship): GenField | null => {
        const t = cById(r.to);
        if (!t) return null;
        const many = isMany(r.dstMult);
        return {
          vis: "-",
          name: r.role || (many ? plural(lower(t.name)) : lower(t.name)),
          base: t.name,
          many,
          static: false,
          final: false,
          def: "",
        };
      })
      .filter((f): f is GenField => f !== null);

  // All fields = real attributes + relationship fields.
  const fieldsOf = (c: ClassModel): GenField[] =>
    c.attrs
      .map(
        (a: Attribute): GenField => ({
          vis: a.vis,
          name: a.name,
          base: a.type,
          many: false,
          static: a.static,
          final: a.final,
          def: a.def,
        })
      )
      .concat(relFields(c));

  // Doc comment block (respects the `comments` option).
  const doc = (text: string, indent: string, docLang: string): string => {
    if (!opts.comments || !text || !text.trim()) return "";
    const lines = text.trim().split("\n");
    if (docLang === "python") return "";
    const open = "/**",
      star = " * ",
      close = " */";
    return indent + open + "\n" + lines.map((l) => indent + star + l).join("\n") + "\n" + indent + close + "\n";
  };

  // ---------------- JAVA ----------------
  const genJavaClass = (c: ClassModel): string => {
    const ext: string[] = [],
      impl: string[] = [];
    for (const pr of parentsOf(c)) {
      const iface = pr.target.stereotype === "interface";
      if (c.stereotype === "interface") ext.push(pr.target.name);
      else if (pr.type === "realization" || iface) impl.push(pr.target.name);
      else ext.push(pr.target.name);
    }
    const gen = c.generics ? "<" + c.generics + ">" : "";
    let sig = "public ";
    if (c.stereotype === "interface") sig += "interface " + c.name + gen;
    else if (c.stereotype === "enum") sig += "enum " + c.name;
    else if (c.stereotype === "record") {
      const comps = fieldsOf(c).map((f) => jType(f) + " " + f.name).join(", ");
      sig += "record " + c.name + gen + "(" + comps + ")";
    } else sig += (c.stereotype === "abstract" ? "abstract " : "") + "class " + c.name + gen;
    if (ext.length) sig += " extends " + ext.join(", ");
    if (impl.length) sig += " implements " + impl.join(", ");

    const isIface = c.stereotype === "interface",
      isEnum = c.stereotype === "enum",
      isRecord = c.stereotype === "record";
    const B: string[] = [];
    if (isEnum) {
      B.push("    " + (c.enumVals.length ? c.enumVals.join(", ") : "/* no constants */") + ";");
    }
    const fields = fieldsOf(c);
    if (!isIface && !isEnum && !isRecord)
      for (const f of fields) {
        let mod = ["private", f.static ? "static" : "", f.final ? "final" : ""].filter(Boolean).join(" ");
        if (f.vis === "+") mod = mod.replace("private", "public");
        if (f.vis === "#") mod = mod.replace("private", "protected");
        B.push("    " + mod + " " + jType(f) + " " + f.name + (f.def ? " = " + f.def : "") + ";");
      }
    // constructors
    const ctorLines: string[] = [];
    if (!isIface && !isEnum && !isRecord) {
      if (c.ctors.length) for (const k of ctorLines2(c)) ctorLines.push(k);
      else if (opts.ctor && fields.filter((f) => !f.static).length) {
        const fs = fields.filter((f) => !f.static);
        ctorLines.push("    public " + c.name + "(" + fs.map((f) => jType(f) + " " + f.name).join(", ") + ") {");
        fs.forEach((f) => ctorLines.push("        this." + f.name + " = " + f.name + ";"));
        ctorLines.push("    }");
      }
    }
    // getters/setters — skip any that would collide with an explicit method
    const acc: string[] = [];
    const methodNames = new Set(c.methods.map((m) => m.name));
    if (opts.getters && !isIface && !isEnum && !isRecord)
      for (const f of fields.filter((f) => !f.static)) {
        const T = jType(f),
          G = (T === "boolean" ? "is" : "get") + cap(f.name);
        if (!methodNames.has(G)) acc.push("    public " + T + " " + G + "() {\n        return " + f.name + ";\n    }");
        const S = "set" + cap(f.name);
        if (!f.final && !methodNames.has(S))
          acc.push("    public void " + S + "(" + T + " " + f.name + ") {\n        this." + f.name + " = " + f.name + ";\n    }");
      }
    // methods
    const methods = c.methods.map((m: Method) => {
      const p = m.params || "";
      if (isIface)
        return "    " + (m.static ? "static " : "") + (m.ret || "void") + " " + m.name + "(" + p + ")" + (m.static ? " {\n        // TODO\n    }" : ";");
      const mod = [
        m.vis === "+" ? "public" : m.vis === "#" ? "protected" : m.vis === "-" ? "private" : "",
        m.static ? "static" : "",
        m.abstract ? "abstract" : "",
      ]
        .filter(Boolean)
        .join(" ");
      if (m.abstract) return "    " + mod + " " + (m.ret || "void") + " " + m.name + "(" + p + ");";
      let body = "        // TODO";
      if ((m.ret || "void") !== "void") body += "\n        return " + defJava(m.ret) + ";";
      return "    " + mod + " " + (m.ret || "void") + " " + m.name + "(" + p + ") {\n" + body + "\n    }";
    });
    // toString / equals
    const extra: string[] = [];
    if (opts.tostring && !isIface && !isRecord) {
      const parts = fields.filter((f) => !f.static).map((f) => f.name + '=" + ' + f.name + ' + "');
      extra.push('    @Override\n    public String toString() {\n        return "' + c.name + "{" + parts.join(", ") + '}";\n    }');
    }
    if (opts.equals && !isIface && !isEnum && !isRecord) {
      const fs = fields.filter((f) => !f.static);
      extra.push(
        "    @Override\n    public boolean equals(Object o) {\n        if (this == o) return true;\n        if (!(o instanceof " +
          c.name +
          ")) return false;\n        " +
          c.name +
          " that = (" +
          c.name +
          ") o;\n        return " +
          (fs.length ? fs.map((f) => "Objects.equals(" + f.name + ", that." + f.name + ")").join(" && ") : "true") +
          ";\n    }"
      );
      extra.push("    @Override\n    public int hashCode() {\n        return Objects.hash(" + fs.map((f) => f.name).join(", ") + ");\n    }");
    }
    const inner = [B.join("\n"), ctorLines.join("\n"), acc.join("\n\n"), methods.join("\n\n"), extra.join("\n\n")]
      .filter((s) => s && s.trim())
      .join("\n\n");
    return doc(c.note, "", "java") + sig + " {\n" + inner + (inner ? "\n" : "") + "}";
  };

  const genJava = (): string => {
    const pkg = d.pkg ? "package " + d.pkg + ";\n\n" : "";
    const needList = d.classes.some((c) => relFields(c).some((f) => f.many));
    const imp = needList
      ? "import java.util.List;\nimport java.util.Objects;\n\n"
      : d.classes.some(() => opts.equals)
      ? "import java.util.Objects;\n\n"
      : "";
    return pkg + imp + d.classes.map(genJavaClass).join("\n\n");
  };

  // ---------------- PYTHON ----------------
  const genPyClass = (c: ClassModel): string => {
    if (c.stereotype === "enum") {
      const body = c.enumVals.length ? c.enumVals.map((v) => "    " + v + " = auto()").join("\n") : "    pass";
      return "class " + c.name + "(Enum):\n" + body;
    }
    const parentNames = parentsOf(c).map((p) => p.target.name);
    const gp = c.generics ? c.generics.split(",").map((g) => g.trim().split(/\s+/)[0]).filter(Boolean) : [];
    const bases = [...parentNames];
    if (gp.length) bases.push("Generic[" + gp.join(", ") + "]");
    if (c.stereotype === "interface") bases.push("ABC");
    else if (c.stereotype === "abstract" && parentNames.length === 0) bases.push("ABC");
    const deco = c.stereotype === "record" ? "@dataclass\n" : "";
    const head = deco + "class " + c.name + (bases.length ? "(" + bases.join(", ") + ")" : "") + ":";
    const fields = fieldsOf(c).filter((f) => !f.static),
      statics = fieldsOf(c).filter((f) => f.static);
    const body: string[] = [];
    if (c.note && opts.comments) body.push('    """' + c.note.trim() + '"""');
    if (c.stereotype === "record") {
      fieldsOf(c).forEach((f) =>
        body.push("    " + pyName(f) + ": " + pyT(f) + (f.def ? " = " + f.def : f.many ? " = field(default_factory=list)" : ""))
      );
    } else {
      statics.forEach((f) => body.push("    " + pyName(f) + ": " + pyT(f) + " = " + (f.def || pyDefault(f))));
      if (c.stereotype !== "interface" && (fields.length || c.ctors.length)) {
        const cp = c.ctors.length ? pyParams(c.ctors[0].params) : "";
        body.push("    def __init__(self" + (cp ? ", " + cp : "") + "):");
        if (fields.length) fields.forEach((f) => body.push("        self." + pyName(f) + ": " + pyT(f) + " = " + (f.def || pyDefault(f))));
        else body.push("        pass");
      }
    }
    for (const m of c.methods) {
      const params = pyParams(m.params),
        abs = m.abstract || c.stereotype === "interface";
      if (m.static) body.push("    @staticmethod");
      else if (abs) body.push("    @abstractmethod");
      const self = m.static ? "" : "self";
      const arglist = [self, params].filter(Boolean).join(", ");
      body.push("    def " + m.name + "(" + arglist + ") -> " + pyT({ base: m.ret, many: false }) + ":");
      body.push(abs ? "        ..." : "        pass");
    }
    if (opts.tostring && c.stereotype !== "interface" && c.stereotype !== "record") {
      const parts = fields.map((f) => pyName(f) + "={self." + pyName(f) + "}");
      body.push("    def __repr__(self) -> str:");
      body.push('        return f"' + c.name + "(" + parts.join(", ") + ')"');
    }
    if (!body.length) body.push("    pass");
    return head + "\n" + body.join("\n");
  };

  const genPython = (): string => {
    const heads: string[] = [];
    if (d.classes.some((c) => c.stereotype === "interface" || c.stereotype === "abstract" || c.methods.some((m) => m.abstract)))
      heads.push("from abc import ABC, abstractmethod");
    if (d.classes.some((c) => c.stereotype === "enum")) heads.push("from enum import Enum, auto");
    if (d.classes.some((c) => c.stereotype === "record")) heads.push("from dataclasses import dataclass, field");
    if (d.classes.some((c) => c.generics)) heads.push("from typing import Generic, TypeVar");
    const tvs = new Set<string>();
    d.classes.forEach((c) => c.generics && c.generics.split(",").forEach((g) => { const n = g.trim().split(/\s+/)[0]; if (n) tvs.add(n); }));
    const tvDecls = tvs.size ? [...tvs].map((t) => t + ' = TypeVar("' + t + '")').join("\n") + "\n\n\n" : "";
    const head = (heads.length ? heads.join("\n") + "\n\n\n" : "") + tvDecls;
    return head + d.classes.map(genPyClass).join("\n\n\n");
  };

  // ---------------- TYPESCRIPT ----------------
  const genTsClass = (c: ClassModel): string => {
    if (c.stereotype === "enum")
      return (
        doc(c.note, "", "ts") +
        "export enum " + c.name + " {\n" + (c.enumVals.length ? c.enumVals.map((v) => "    " + v).join(",\n") : "") + "\n}"
      );
    const gen = c.generics ? "<" + c.generics + ">" : "";
    const parents = parentsOf(c);
    const ext: string[] = [],
      impl: string[] = [];
    for (const p of parents) {
      if (c.stereotype === "interface") ext.push(p.target.name);
      else if (p.type === "realization" || p.target.stereotype === "interface") impl.push(p.target.name);
      else ext.push(p.target.name);
    }
    if (c.stereotype === "interface") {
      const body = fieldsOf(c)
        .map((f) => "    " + f.name + ": " + tsT(f) + ";")
        .concat(c.methods.map((m) => "    " + m.name + "(" + tsParams(m.params) + "): " + tsB(m.ret) + ";"));
      return (
        doc(c.note, "", "ts") +
        "export interface " + c.name + gen + (ext.length ? " extends " + ext.join(", ") : "") + " {\n" + body.join("\n") + "\n}"
      );
    }
    let sig = "export " + (c.stereotype === "abstract" ? "abstract " : "") + "class " + c.name + gen;
    if (ext.length) sig += " extends " + ext[0];
    if (impl.length) sig += " implements " + impl.join(", ");
    const fields = fieldsOf(c);
    const B: string[] = [];
    fields.forEach((f) => {
      const mod = [tsVis[f.vis], f.static ? "static" : "", f.final ? "readonly" : ""].filter(Boolean).join(" ");
      B.push("    " + mod + " " + f.name + ": " + tsT(f) + (f.def ? " = " + f.def : f.many ? " = []" : "") + ";");
    });
    const inst = fields.filter((f) => !f.static);
    if (opts.ctor && !c.ctors.length && inst.length) {
      B.push(
        "\n    constructor(" +
          inst.map((f) => f.name + ": " + tsT(f)).join(", ") +
          ") {\n" +
          inst.map((f) => "        this." + f.name + " = " + f.name + ";").join("\n") +
          "\n    }"
      );
    } else if (c.ctors.length) {
      c.ctors.forEach((k) => B.push("\n    constructor(" + tsParams(k.params) + ") {\n        // TODO\n    }"));
    }
    c.methods.forEach((m) => {
      const mod = [m.static ? "static" : "", m.abstract ? "abstract" : ""].filter(Boolean).join(" ");
      if (m.abstract) B.push("\n    " + (mod ? mod + " " : "") + m.name + "(" + tsParams(m.params) + "): " + tsB(m.ret) + ";");
      else
        B.push(
          "\n    " +
            (mod ? mod + " " : "") +
            m.name +
            "(" +
            tsParams(m.params) +
            "): " +
            tsB(m.ret) +
            " {\n        // TODO" +
            ((m.ret || "void") !== "void" ? "\n        return " + tsDef(m.ret) + ";" : "") +
            "\n    }"
        );
    });
    return doc(c.note, "", "ts") + sig + " {\n" + B.join("\n") + "\n}";
  };

  const genTs = (): string => d.classes.map(genTsClass).join("\n\n");

  // ---------------- C# ----------------
  const genCsClass = (c: ClassModel): string => {
    if (c.stereotype === "enum")
      return (
        doc(c.note, "", "cs") +
        "public enum " + c.name + "\n{\n" + (c.enumVals.length ? c.enumVals.map((v) => "    " + v).join(",\n") : "") + "\n}"
      );
    const gen = c.generics ? "<" + c.generics.replace(/\s+extends\s+\w+/g, "") + ">" : "";
    const bases: string[] = [];
    for (const p of parentsOf(c)) bases.push(p.target.name);
    if (c.stereotype === "interface") {
      const body = fieldsOf(c)
        .map((f) => "    " + csT(f) + " " + cap(f.name) + " { get; set; }")
        .concat(c.methods.map((m) => "    " + csB(m.ret) + " " + cap(m.name) + "(" + csParams(m.params) + ");"));
      return (
        doc(c.note, "", "cs") +
        "public interface " + c.name + gen + (bases.length ? " : " + bases.join(", ") : "") + "\n{\n" + body.join("\n") + "\n}"
      );
    }
    const kind = c.stereotype === "abstract" ? "abstract class" : c.stereotype === "record" ? "record" : "class";
    let sig = "public " + kind + " " + c.name + gen;
    if (bases.length) sig += " : " + bases.join(", ");
    const fields = fieldsOf(c);
    const B: string[] = [];
    fields.forEach((f) => {
      const mod = csVis[f.vis] + (f.static ? " static" : "") + (f.final ? " readonly" : "");
      if (!f.static && !f.final && f.vis === "+")
        B.push(
          "    public " + csT(f) + " " + cap(f.name) + " { get; set; }" + (f.def ? " = " + f.def + ";" : f.many ? " = new();" : "")
        );
      else B.push("    " + mod + " " + csT(f) + " " + f.name + (f.def ? " = " + f.def : f.many ? " = new()" : "") + ";");
    });
    const inst = fields.filter((f) => !f.static);
    if (opts.ctor && !c.ctors.length && inst.length)
      B.push(
        "\n    public " +
          c.name +
          "(" +
          inst.map((f) => csT(f) + " " + f.name).join(", ") +
          ")\n    {\n" +
          inst.map((f) => "        " + (f.vis === "+" ? cap(f.name) : f.name) + " = " + f.name + ";").join("\n") +
          "\n    }"
      );
    else if (c.ctors.length)
      c.ctors.forEach((k) => B.push("\n    public " + c.name + "(" + csParams(k.params) + ")\n    {\n        // TODO\n    }"));
    c.methods.forEach((m) => {
      const mod = csVis[m.vis] + (m.static ? " static" : "") + (m.abstract ? " abstract" : "");
      if (m.abstract) B.push("\n    " + mod + " " + csB(m.ret) + " " + cap(m.name) + "(" + csParams(m.params) + ");");
      else
        B.push(
          "\n    " +
            mod +
            " " +
            csB(m.ret) +
            " " +
            cap(m.name) +
            "(" +
            csParams(m.params) +
            ")\n    {\n        // TODO" +
            ((m.ret || "void") !== "void" ? "\n        return " + csDef(m.ret) + ";" : "") +
            "\n    }"
        );
    });
    if (opts.tostring) {
      const parts = inst.map((f) => cap(f.name) + "={" + cap(f.name) + "}");
      B.push('\n    public override string ToString() => $"' + c.name + "{" + parts.join(", ") + '}";');
    }
    return doc(c.note, "", "cs") + sig + "\n{\n" + B.join("\n") + "\n}";
  };

  const genCs = (): string => {
    const needList = d.classes.some((c) => relFields(c).some((f) => f.many));
    const head =
      "using System;\n" +
      (needList ? "using System.Collections.Generic;\n" : "") +
      "\n" +
      (d.pkg ? "namespace " + d.pkg + ";\n\n" : "");
    return head + d.classes.map(genCsClass).join("\n\n");
  };

  // ---------------- C++ ----------------
  const genCppClass = (c: ClassModel): string => {
    if (c.stereotype === "enum") {
      return (
        doc(c.note, "", "cpp") +
        "enum class " + c.name + " {\n    " + (c.enumVals.length ? c.enumVals.join(",\n    ") : "") + "\n};"
      );
    }
    const gen = c.generics
      ? "template <" + c.generics.split(",").map((g) => "typename " + g.trim().split(/\s+/)[0]).join(", ") + ">\n"
      : "";
    const parents = parentsOf(c);
    const bases = parents.map((p) => "public " + p.target.name);
    const isIface = c.stereotype === "interface";
    const fields = fieldsOf(c);
    const pub: string[] = [], prot: string[] = [], priv: string[] = [];
    const put = (vis: string, line: string) => (vis === "+" ? pub : vis === "#" ? prot : priv).push(line);
    if (isIface) pub.push("virtual ~" + c.name + "() = default;");
    fields.forEach((f) => put(f.vis, (f.static ? "static " : "") + cppT(f) + " " + f.name + (f.def ? " = " + f.def : "") + ";"));
    const inst = fields.filter((f) => !f.static);
    if (!isIface) {
      if (c.ctors.length) c.ctors.forEach((k) => pub.push(c.name + "(" + cppParams(k.params) + ");"));
      else if (opts.ctor && inst.length) pub.push(c.name + "(" + inst.map((f) => cppT(f) + " " + f.name).join(", ") + ");");
    }
    c.methods.forEach((m) => {
      const ret = cppB(m.ret), params = cppParams(m.params);
      if (isIface || m.abstract) put(m.vis, "virtual " + ret + " " + m.name + "(" + params + ") = 0;");
      else
        put(
          m.vis,
          (m.static ? "static " : parents.length ? "virtual " : "") + ret + " " + m.name + "(" + params + ") {\n        // TODO" +
            ((m.ret || "void") !== "void" ? "\n        return {};" : "") + "\n    }"
        );
    });
    const section = (label: string, lines: string[]) =>
      lines.length ? label + ":\n" + lines.map((l) => "    " + l).join("\n") + "\n" : "";
    const body = section("public", pub) + section("protected", prot) + section("private", priv);
    return doc(c.note, "", "cpp") + gen + "class " + c.name + (bases.length ? " : " + bases.join(", ") : "") + " {\n" + body + "};";
  };
  const genCpp = (): string => {
    const inc = new Set<string>();
    d.classes.forEach((c) =>
      fieldsOf(c).forEach((f) => {
        const t = cppT(f);
        if (t.includes("std::string")) inc.add("string");
        if (t.includes("std::vector")) inc.add("vector");
        if (t.includes("std::map")) inc.add("map");
        if (t.includes("std::set")) inc.add("set");
        if (t.includes("std::any")) inc.add("any");
      })
    );
    const header = [...inc].sort().map((h) => "#include <" + h + ">").join("\n");
    return (header ? header + "\n\n" : "") + d.classes.map(genCppClass).join("\n\n");
  };

  // ---------------- JavaScript ----------------
  const genJsClass = (c: ClassModel): string => {
    if (c.stereotype === "enum") {
      const vals = c.enumVals.length ? c.enumVals.map((v) => '  ' + v + ': "' + v + '"').join(",\n") : "";
      return doc(c.note, "", "js") + "export const " + c.name + " = Object.freeze({\n" + vals + "\n});";
    }
    const parents = parentsOf(c);
    const ext = parents.length ? parents[0].target.name : "";
    const others = parents.slice(1).map((p) => p.target.name);
    const isIface = c.stereotype === "interface";
    const fields = fieldsOf(c);
    const inst = fields.filter((f) => !f.static);
    const B: string[] = [];
    fields.filter((f) => f.static).forEach((f) => B.push("  static " + jsName(f) + " = " + (f.def || jsDefault(f)) + ";"));
    inst.forEach((f) => B.push("  " + jsName(f) + " = " + (f.def || jsDefault(f)) + ";"));
    if (!isIface && (c.ctors.length || (opts.ctor && inst.length))) {
      const params = c.ctors.length ? paramNames(c.ctors[0].params) : inst.map((f) => f.name).join(", ");
      B.push("");
      B.push("  constructor(" + params + ") {");
      if (ext) B.push("    super();");
      if (!c.ctors.length) inst.forEach((f) => B.push("    this." + jsName(f) + " = " + f.name + ";"));
      else B.push("    // TODO");
      B.push("  }");
    }
    c.methods.forEach((m) => {
      B.push("");
      B.push("  " + (m.static ? "static " : "") + m.name + "(" + paramNames(m.params) + ") {");
      if (isIface || m.abstract) B.push('    throw new Error("Not implemented");');
      else {
        B.push("    // TODO");
        if ((m.ret || "void") !== "void") B.push("    return " + jsRetDefault(m.ret) + ";");
      }
      B.push("  }");
    });
    const cmt = others.length ? " // implements " + others.join(", ") : "";
    return doc(c.note, "", "js") + "export class " + c.name + (ext ? " extends " + ext : "") + cmt + " {\n" + B.join("\n") + "\n}";
  };
  const genJs = (): string => d.classes.map(genJsClass).join("\n\n");

  // ---------------- dispatch ----------------
  switch (lang) {
    case "java":
      return genJava();
    case "python":
      return genPython();
    case "typescript":
      return genTs();
    case "csharp":
      return genCs();
    case "cpp":
      return genCpp();
    case "javascript":
      return genJs();
  }
}
