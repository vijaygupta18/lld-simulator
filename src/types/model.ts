// Core domain types for the LLD class-diagram studio.

export type Visibility = "+" | "-" | "#" | "~";
export type Stereotype = "class" | "abstract" | "interface" | "enum" | "record";
export type RelType =
  | "inheritance"
  | "realization"
  | "composition"
  | "aggregation"
  | "association"
  | "dependency";
export type Lang = "java" | "python" | "typescript" | "csharp" | "cpp" | "javascript";

export interface Attribute {
  vis: Visibility;
  name: string;
  type: string;
  def: string;
  static: boolean;
  final: boolean;
}

export interface Method {
  vis: Visibility;
  name: string;
  params: string; // Java-style "Type name, Type name"
  ret: string;
  static: boolean;
  abstract: boolean;
}

export interface Ctor {
  vis: Visibility;
  params: string;
}

export interface ClassModel {
  id: string;
  name: string;
  stereotype: Stereotype;
  generics: string;
  x: number;
  y: number;
  attrs: Attribute[];
  methods: Method[];
  ctors: Ctor[];
  enumVals: string[];
  note: string;
}

export interface Relationship {
  id: string;
  from: string;
  to: string;
  type: RelType;
  label: string;
  role: string;
  srcMult: string;
  dstMult: string;
}

export interface Diagram {
  classes: ClassModel[];
  rels: Relationship[];
  pkg: string;
}

export interface CodeGenOptions {
  ctor: boolean;
  getters: boolean;
  tostring: boolean;
  equals: boolean;
  comments: boolean;
}

export interface Problem {
  id: string;
  title: string;
  diff: "Easy" | "Medium" | "Hard";
  patterns: string;
  statement: string;
  reqs: string[];
  classes: ProblemClassSpec[];
  rels: ProblemRelSpec[];
}

export type ProblemClassSpec = [
  string,
  Stereotype,
  { a?: string[]; m?: string[]; vals?: string[]; note?: string; gen?: string }?
];

export type ProblemRelSpec = [
  string,
  string,
  RelType,
  { dstMult?: string; srcMult?: string; role?: string; label?: string }?
];

export interface Issue {
  severity: "error" | "warn";
  classId?: string;
  where: string;
  msg: string;
}
