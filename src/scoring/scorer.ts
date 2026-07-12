// Solution scoring — faithful port of ClassForge's scoreSolution().
// Compares a candidate diagram (user) against a reference diagram (ref).
// Pure: no DOM / localStorage.

import type {
  Diagram,
  ClassModel,
  Relationship,
} from "@/types/model";

export interface ScoreCategory {
  name: string;
  val: string;
  pct: number;
}

export interface ScoreResult {
  total: number;
  cats: ScoreCategory[];
  missingClasses: string[];
  wrongKind: { name: string; exp: string; got: string }[];
  missingRels: { from: string; to: string; type: string }[];
}

const norm = (s: string): string =>
  String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");

export function scoreSolution(user: Diagram, ref: Diagram): ScoreResult {
  const uc = user.classes,
    ur = user.rels;

  const uByName: Record<string, ClassModel> = {};
  uc.forEach((c: ClassModel) => (uByName[norm(c.name)] = c));

  const missingClasses: string[] = [];
  const wrongKind: { name: string; exp: string; got: string }[] = [];
  let classHit = 0,
    kindHit = 0;

  ref.classes.forEach((rc: ClassModel) => {
    const u = uByName[norm(rc.name)];
    if (u) {
      classHit++;
      if (u.stereotype === rc.stereotype) kindHit++;
      else wrongKind.push({ name: rc.name, exp: rc.stereotype, got: u.stereotype });
    } else missingClasses.push(rc.name);
  });

  const uSet: Record<string, number> = {};
  ur.forEach((r: Relationship) => {
    const f = uc.find((c: ClassModel) => c.id === r.from),
      t = uc.find((c: ClassModel) => c.id === r.to);
    if (f && t) uSet[norm(f.name) + "|" + norm(t.name) + "|" + r.type] = 1;
  });

  let relHit = 0;
  const missingRels: { from: string; to: string; type: string }[] = [];
  ref.rels.forEach((rr: Relationship) => {
    const f = ref.classes.find((c: ClassModel) => c.id === rr.from),
      t = ref.classes.find((c: ClassModel) => c.id === rr.to);
    if (!f || !t) return;
    if (uSet[norm(f.name) + "|" + norm(t.name) + "|" + rr.type]) relHit++;
    else missingRels.push({ from: f.name, to: t.name, type: rr.type });
  });

  let methTotal = 0,
    methHit = 0;
  ref.classes.forEach((rc: ClassModel) => {
    const u = uByName[norm(rc.name)];
    rc.methods.forEach((m) => {
      methTotal++;
      if (u && u.methods.some((um) => norm(um.name) === norm(m.name))) methHit++;
    });
  });

  const cS = ref.classes.length ? classHit / ref.classes.length : 1,
    rS = ref.rels.length ? relHit / ref.rels.length : 1,
    kS = classHit ? kindHit / classHit : 1,
    mS = methTotal ? methHit / methTotal : 1;
  const total = Math.round((cS * 0.4 + rS * 0.32 + kS * 0.13 + mS * 0.15) * 100);

  return {
    total,
    cats: [
      { name: "Classes identified", val: classHit + "/" + ref.classes.length, pct: cS },
      { name: "Relationships", val: relHit + "/" + ref.rels.length, pct: rS },
      { name: "Correct kinds", val: kindHit + "/" + classHit, pct: kS },
      { name: "Key methods", val: methHit + "/" + methTotal, pct: mS },
    ],
    missingClasses,
    wrongKind,
    missingRels: missingRels.slice(0, 10),
  };
}
