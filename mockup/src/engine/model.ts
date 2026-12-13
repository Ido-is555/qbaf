import { evaluate, mulberry32, type QEdge, type QNode, type Strengths } from "./dfquad";
import { ARGS, EDGES, ROOT, type Argument } from "../data/case";

export interface Hypo { id: string; title: string; target: string; type: "support" | "attack"; base: number }
export interface Scenario { removed: string[]; overrides: Record<string, number>; hypos: Hypo[] }
export const EMPTY: Scenario = { removed: [], overrides: {}, hypos: [] };

export interface Preset extends Scenario { id: string; name: string; desc: string }
export const PRESETS: Preset[] = [
  { id: "no-eyewitness", name: "הסרת עדות הראייה", desc: "הסרת זיהוי ע\"ת 1 מהמודל", removed: ["P1"], overrides: {}, hypos: [] },
  { id: "no-camera", name: "הסרת תיעוד המצלמות", desc: "התעלמות מתיעוד מצלמות האבטחה", removed: ["P2"], overrides: {}, hypos: [] },
  { id: "no-fingerprint", name: "הסרת טביעת האצבע", desc: "הוצאת ראיית מז\"פ מהמודל", removed: ["P3"], overrides: {}, hypos: [] },
  { id: "strong-alibi", name: "חיזוק האליבי", desc: "תיעוד חיצוני לאליבי ונתוני איכון מדויקים", removed: [], overrides: { D1: 0.85, D8: 0.9, D9: 0.7 }, hypos: [] },
  { id: "low-reliability", name: "הפחתת אמינות העד", desc: "משקל בסיס 0.45 לזיהוי עד הראייה", removed: [], overrides: { P1: 0.45 }, hypos: [] },
  { id: "hypo-counter", name: "טיעון נגד היפותטי", desc: "עד חדש מוסר כי ראה אדם אחר בזירה", removed: [], overrides: {}, hypos: [{ id: "H1", title: "עד היפותטי: אדם אחר נראה בזירה", target: "C0", type: "attack", base: 0.6 }] },
  { id: "combined", name: "תרחיש משולב", desc: "ביטול הראיות התלויות + חיזוק האיכון", removed: ["P4", "P8"], overrides: { P1: 0.7, D8: 0.85 }, hypos: [] },
];

export function hypoToArg(h: Hypo): Argument {
  return {
    id: h.id, title: h.title, text: "טיעון היפותטי שנוסף בסימולציה — אינו מופיע במסמך המקור.",
    side: h.type === "attack" ? "defense" : "prosecution", kind: "counter", speaker: "סימולציה (משתמש)",
    base: h.base, confidence: 1, verification: "hypothetical", paraId: "", quote: "", agent: "strategy", hypothetical: true,
  };
}

export function build(sc: Scenario = EMPTY): { nodes: QNode[]; edges: QEdge[] } {
  const removed = new Set(sc.removed);
  const nodes: QNode[] = ARGS.filter((a) => !removed.has(a.id)).map((a) => ({ id: a.id, base: sc.overrides[a.id] ?? a.base }));
  sc.hypos.forEach((h) => nodes.push({ id: h.id, base: sc.overrides[h.id] ?? h.base }));
  const edges: QEdge[] = EDGES.filter((e) => !removed.has(e.source) && !removed.has(e.target)).map(({ source, target, type }) => ({ source, target, type }));
  sc.hypos.forEach((h) => { if (!removed.has(h.target)) edges.push({ source: h.id, target: h.target, type: h.type }); });
  return { nodes, edges };
}

export function run(sc: Scenario = EMPTY): Strengths {
  const { nodes, edges } = build(sc);
  return evaluate(nodes, edges);
}

export const ORIGINAL = run();
export const ROOT_ORIG = ORIGINAL[ROOT];

/** Counterfactual contribution: root(original) − root(without argument). */
export const CONTRIB: Record<string, number> = Object.fromEntries(
  ARGS.filter((a) => a.id !== ROOT).map((a) => [a.id, ROOT_ORIG - run({ ...EMPTY, removed: [a.id] })[ROOT]])
);
export const RANKED = Object.entries(CONTRIB).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
export const CRITICAL = RANKED.slice(0, 4).map(([id]) => id);

/** Nodes downstream (towards the root) of a given argument. */
export function pathToRoot(id: string): { nodes: Set<string>; edges: Set<string> } {
  const nodes = new Set<string>([id]);
  const edges = new Set<string>();
  const stack = [id];
  while (stack.length) {
    const cur = stack.pop()!;
    EDGES.filter((e) => e.source === cur).forEach((e) => { edges.add(e.id); if (!nodes.has(e.target)) { nodes.add(e.target); stack.push(e.target); } });
  }
  return { nodes, edges };
}
/** All arguments that (transitively) feed into an argument. */
export function upstream(id: string): Set<string> {
  const out = new Set<string>();
  const stack = [id];
  while (stack.length) {
    const cur = stack.pop()!;
    EDGES.filter((e) => e.target === cur).forEach((e) => { if (!out.has(e.source)) { out.add(e.source); stack.push(e.source); } });
  }
  return out;
}

export function bestSet(k = 3): { ids: string[]; delta: number } {
  const ids = ARGS.filter((a) => a.id !== ROOT).map((a) => a.id);
  let best = { ids: [] as string[], delta: 0 };
  const rec = (start: number, chosen: string[]) => {
    if (chosen.length === k) {
      const d = run({ ...EMPTY, removed: chosen })[ROOT] - ROOT_ORIG;
      if (Math.abs(d) > Math.abs(best.delta)) best = { ids: [...chosen], delta: d };
      return;
    }
    for (let i = start; i < ids.length; i++) rec(i + 1, [...chosen, ids[i]]);
  };
  rec(0, []);
  return best;
}

export function scenarioRoot(sc: Scenario) { return run(sc)[ROOT]; }

// ---------- Sensitivity ----------
export interface SensConfig { target: string; params: string[]; range: number; n: number; seed: number }
export function sensitivity(cfg: SensConfig) {
  const rnd = mulberry32(cfg.seed);
  const baseOf = (id: string) => ARGS.find((a) => a.id === id)!.base;
  const samples: number[] = [];
  for (let i = 0; i < cfg.n; i++) {
    const ov: Record<string, number> = {};
    cfg.params.forEach((p) => {
      const b = baseOf(p);
      const lo = Math.max(0, b - cfg.range), hi = Math.min(1, b + cfg.range);
      ov[p] = lo + (hi - lo) * rnd();
    });
    samples.push(run({ ...EMPTY, overrides: ov })[cfg.target]);
  }
  const mean = samples.reduce((s, x) => s + x, 0) / samples.length;
  const std = Math.sqrt(samples.reduce((s, x) => s + (x - mean) ** 2, 0) / samples.length);
  const min = Math.min(...samples), max = Math.max(...samples);
  const bins = 20;
  const lo = Math.floor(min * 20) / 20, hi = Math.ceil(max * 20) / 20 || 1;
  const w = (hi - lo) / bins || 0.01;
  const hist = Array.from({ length: bins }, (_, i) => ({ x: lo + w * (i + 0.5), label: (lo + w * i).toFixed(2), count: 0 }));
  samples.forEach((s) => { const i = Math.min(bins - 1, Math.floor((s - lo) / w)); hist[i].count++; });
  const orig = ORIGINAL[cfg.target];
  const tornado = cfg.params.map((p) => {
    const b = baseOf(p);
    const low = run({ ...EMPTY, overrides: { [p]: Math.max(0, b - cfg.range) } })[cfg.target] - orig;
    const high = run({ ...EMPTY, overrides: { [p]: Math.min(1, b + cfg.range) } })[cfg.target] - orig;
    return { id: p, low, high, span: Math.abs(high - low) };
  }).sort((a, b) => b.span - a.span);
  const curveIds = tornado.slice(0, 4).map((t) => t.id);
  const curve = Array.from({ length: 21 }, (_, i) => {
    const v = i / 20;
    const row: Record<string, number> = { v };
    curveIds.forEach((p) => (row[p] = run({ ...EMPTY, overrides: { [p]: v } })[cfg.target]));
    return row;
  });
  return { samples, mean, std, min, max, hist, tornado, curve, curveIds, orig };
}
