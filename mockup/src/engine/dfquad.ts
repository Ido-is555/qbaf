/**
 * DF-QuAD gradual semantics for acyclic QBAFs — a TypeScript port of
 * poc/backend/qbaf_engine.py (Rago et al., 2016).
 *
 *   F(v1..vn) = 1 - Π(1 - vi)            (F() = 0)
 *   C(τ, va, vs) = τ                      if va = vs
 *                = τ - τ·|vs - va|        if va > vs
 *                = τ + (1-τ)·|vs - va|    if va < vs
 *
 * Computed exactly in topological order for DAGs; falls back to iteration
 * until convergence if a cycle is present.
 */
export type RelType = "support" | "attack";
export interface QNode { id: string; base: number }
export interface QEdge { source: string; target: string; type: RelType }
export type Strengths = Record<string, number>;

const clamp = (x: number) => Math.max(0, Math.min(1, x));

export function aggregate(scores: number[]): number {
  if (!scores.length) return 0;
  return 1 - scores.reduce((p, v) => p * (1 - clamp(v)), 1);
}

export function combine(base: number, vAtt: number, vSup: number): number {
  if (vAtt === vSup) return base;
  if (vAtt > vSup) return base - base * Math.abs(vSup - vAtt);
  return base + (1 - base) * Math.abs(vSup - vAtt);
}

export function evaluate(nodes: QNode[], edges: QEdge[]): Strengths {
  const ids = new Set(nodes.map((n) => n.id));
  const es = edges.filter((e) => ids.has(e.source) && ids.has(e.target));
  const base: Strengths = {};
  nodes.forEach((n) => (base[n.id] = clamp(n.base)));
  const incoming: Record<string, QEdge[]> = {};
  const indeg: Record<string, number> = {};
  nodes.forEach((n) => { incoming[n.id] = []; indeg[n.id] = 0; });
  es.forEach((e) => { incoming[e.target].push(e); indeg[e.target]++; });

  // Kahn topological order (edges point from argument to the argument it affects)
  const out: Record<string, string[]> = {};
  nodes.forEach((n) => (out[n.id] = []));
  es.forEach((e) => out[e.source].push(e.target));
  const queue = nodes.filter((n) => indeg[n.id] === 0).map((n) => n.id);
  const order: string[] = [];
  const deg = { ...indeg };
  while (queue.length) {
    const id = queue.shift()!;
    order.push(id);
    out[id].forEach((t) => { if (--deg[t] === 0) queue.push(t); });
  }

  const s: Strengths = { ...base };
  const step = (id: string, src: Strengths) => {
    const att = incoming[id].filter((e) => e.type === "attack").map((e) => src[e.source]);
    const sup = incoming[id].filter((e) => e.type === "support").map((e) => src[e.source]);
    return combine(base[id], aggregate(att), aggregate(sup));
  };

  if (order.length === nodes.length) {
    order.forEach((id) => (s[id] = step(id, s)));
    return s;
  }
  // cyclic fallback
  let cur = { ...base };
  for (let i = 0; i < 100; i++) {
    const next: Strengths = {};
    let diff = 0;
    nodes.forEach((n) => { next[n.id] = step(n.id, cur); diff = Math.max(diff, Math.abs(next[n.id] - cur[n.id])); });
    cur = next;
    if (diff < 1e-6) break;
  }
  return cur;
}

/** Seeded PRNG (mulberry32) for reproducible Monte-Carlo sensitivity runs. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const fmt = (x: number, d = 2) => (Number.isFinite(x) ? x.toFixed(d) : "—");
export const fmtDelta = (x: number, d = 2) => (x > 0.00049 ? "+" : x < -0.00049 ? "−" : "±") + Math.abs(x).toFixed(d);
