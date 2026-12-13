import React, { memo, useEffect, useMemo, useState } from "react";
import { Background, BackgroundVariant, Handle, MarkerType, Position, ReactFlow, ReactFlowProvider, useReactFlow, useStoreApi, type Edge as RFEdge, type Node as RFNode, type NodeProps, applyNodeChanges, type NodeChange } from "@xyflow/react";
import dagre from "dagre";
import { ChevronDown, Minus, Plus, Scale } from "lucide-react";
import type { Argument, Edge } from "../data/case";
import { KIND_LABEL, ROOT } from "../data/case";
import { SIDE_COLOR, VerIcon, cx } from "./ui";
import { fmt, fmtDelta } from "../engine/dfquad";
import { kbFor } from "../data/knowledge";

export interface GraphApi { zoomIn: () => void; zoomOut: () => void; fit: () => void; focus: (ids: string[]) => void }

interface NodeData extends Record<string, unknown> {
  arg: Argument; strength?: number; delta?: number; showScores: boolean; compact: boolean;
  selected: boolean; dim: boolean; removed: boolean; highlight: boolean; pulse: boolean; pulseKey: number;
  inCount: number; isCollapsed: boolean; onToggle?: (id: string) => void; approved?: boolean; critical?: boolean;
}

const SIZE = { full: { w: 232, h: 100 }, compact: { w: 128, h: 50 }, mini: { w: 178, h: 74 } };

/** Horizontal layout: arguments flow from left to the main claim on the right (natural for RTL). */
function layout(ids: string[], edges: { source: string; target: string }[], compact: boolean, dir: "LR" | "BT" = "LR") {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  const s = dir === "BT" ? SIZE.mini : compact ? SIZE.compact : SIZE.full;
  g.setGraph(dir === "BT" ? { rankdir: "BT", nodesep: 22, ranksep: 58, marginx: 10, marginy: 10 } : { rankdir: "LR", nodesep: compact ? 7 : 14, ranksep: compact ? 40 : 70, marginx: 10, marginy: 10 });
  ids.forEach((id) => g.setNode(id, { width: s.w, height: s.h }));
  edges.forEach((e) => { if (ids.includes(e.source) && ids.includes(e.target)) g.setEdge(e.source, e.target); });
  dagre.layout(g);
  const pos: Record<string, { x: number; y: number }> = {};
  ids.forEach((id) => { const n = g.node(id); pos[id] = { x: n.x - s.w / 2, y: n.y - s.h / 2 }; });
  return pos;
}

const ArgNode = memo(function ArgNode({ data }: NodeProps) {
  const d = data as NodeData;
  const [open, setOpen] = useState(false);
  const a = d.arg;
  const sideColor = SIDE_COLOR[a.side];
  const isRoot = a.id === ROOT;
  const s = d.compact ? SIZE.compact : SIZE.full;
  if (d.compact) {
    const st = d.strength ?? 0;
    return (
      <div dir="rtl" key={d.pulse ? d.pulseKey : undefined} title={`${a.id} · ${a.title}`}
        className={cx("relative rounded-md bg-surface text-right", d.pulse && "propagate")}
        style={{ width: s.w, height: s.h, border: a.hypothetical ? "2px dashed #9333EA" : "1px solid var(--line)", opacity: d.removed ? 0.3 : 1, boxShadow: "var(--shadow)" }}>
        <Handle type="target" position={Position.Left} />
        <Handle type="source" position={Position.Right} />
        <div className="absolute top-0 bottom-0 right-0 w-[3px] rounded-r-md" style={{ background: a.hypothetical ? "#9333EA" : isRoot ? "#0F172A" : sideColor }} />
        <div className="pr-2 pl-1.5 pt-1">
          <div className="flex items-center gap-1">
            <span className="mono text-[11.5px] font-bold">{a.id}</span>
            <span className="flex-1" />
            {d.removed ? <span className="text-[10px] text-muted">הוסר</span> : <span className="mono text-[12px] font-semibold">{fmt(st)}</span>}
          </div>
          <div className="text-[10.5px] text-muted truncate leading-tight" style={{ fontFamily: "var(--font-he)" }}>{a.title}</div>
          {!d.removed && d.delta !== undefined && Math.abs(d.delta) > 0.004 && (
            <span className={cx("absolute -top-2 left-1 mono text-[9.5px] font-bold rounded px-1 text-white", d.delta < 0 ? "bg-attack" : "bg-support")}>{fmtDelta(d.delta)}</span>
          )}
        </div>
      </div>
    );
  }
  const border = a.hypothetical ? "2px dashed #9333EA" : a.review && !d.approved ? "1.5px solid #D97706" : "1px solid var(--line)";
  return (
    <div dir="rtl" key={d.pulse ? d.pulseKey : undefined}
      className={cx("relative rounded-[10px] bg-surface text-right transition-[opacity,box-shadow] duration-200", d.pulse && "propagate", d.selected && "ring-2 ring-brand ring-offset-2 ring-offset-bg")}
      style={{ width: s.w, minHeight: s.h, border, opacity: d.removed ? 0.32 : d.dim ? 0.2 : 1, boxShadow: d.highlight ? "0 0 0 3px rgba(37,99,235,.25), var(--shadow)" : isRoot ? "0 4px 14px rgba(15,23,42,.10)" : "var(--shadow)", background: isRoot ? "linear-gradient(var(--surface),var(--surface)) padding-box" : undefined }}>
      <Handle type="target" position={Position.Left} />
      <Handle type="source" position={Position.Right} />
      <div className="absolute top-0 bottom-0 right-0 w-[4px] rounded-r-[10px]" style={{ background: a.hypothetical ? "#9333EA" : isRoot ? "#0F172A" : sideColor }} />
      <div className={cx("pr-3 pl-2.5", d.compact ? "py-1.5" : "py-2")}>
        <div className="flex items-center gap-1.5 text-[10.5px] text-muted">
          <span className="mono font-semibold text-ink/70">{a.id}</span>
          {!d.compact && <span>·</span>}
          {!d.compact && <span>{isRoot ? "מסקנה מרכזית" : a.hypothetical ? "היפותטי" : KIND_LABEL[a.kind]}</span>}
          <span className="flex-1" />
          {d.critical && !d.compact && <span className="text-[9.5px] font-bold text-attack bg-attack/10 rounded px-1">קריטי</span>}
          {kbFor(a.id).length > 0 && !d.compact && <span title={`${kbFor(a.id).length} מקורות משפטיים מקושרים`} className="text-[#0891B2]"><Scale size={11} /></span>}
          {a.review && !d.approved && <span title="דורש בדיקה אנושית" className="w-1.5 h-1.5 rounded-full bg-warn" />}
          <VerIcon v={a.verification} size={12} />
        </div>
        <div className={cx("font-semibold text-ink leading-snug mt-0.5", d.compact ? "text-[11.5px] line-clamp-2" : isRoot ? "text-[14px]" : "text-[13px] line-clamp-2")} style={{ fontFamily: "var(--font-he)" }}>{a.title}</div>
        {d.showScores && (
          <div className="flex items-center gap-2 mt-1.5">
            {d.removed ? <span className="text-[11px] text-muted">הוסר בסימולציה</span> : (
              <>
                <div className="flex-1 h-[5px] rounded-full bg-surface-2 overflow-hidden ltr">
                  <div className="h-full rounded-full transition-all duration-500" style={{ width: `${(d.strength ?? 0) * 100}%`, background: (d.strength ?? 0) >= 0.6 ? "#16A34A" : (d.strength ?? 0) >= 0.4 ? "#D97706" : "#DC2626" }} />
                </div>
                <span className="mono text-[12px] font-semibold text-ink">{fmt(d.strength ?? 0)}</span>
                {d.delta !== undefined && Math.abs(d.delta) > 0.004 && (
                  <span className={cx("mono text-[10.5px] font-semibold rounded px-1", d.delta < 0 ? "text-attack bg-attack/10" : "text-support bg-support/10")}>{fmtDelta(d.delta)}</span>
                )}
              </>
            )}
            {!d.compact && (
              <button className="nodrag text-faint hover:text-ink cursor-pointer" onClick={(e) => { e.stopPropagation(); setOpen((o) => !o); }} title="פרטים">
                <ChevronDown size={14} className={cx("transition-transform", open && "rotate-180")} />
              </button>
            )}
          </div>
        )}
        {open && !d.compact && (
          <div className="mt-1.5 pt-1.5 border-t border-line grid grid-cols-3 gap-1 text-[10.5px] text-muted">
            <span>בסיס <b className="mono text-ink">{fmt(a.base)}</b></span>
            <span>Confidence <b className="mono text-ink">{fmt(a.confidence)}</b></span>
            <span>עמ' <b className="mono text-ink">{a.paraId ? a.paraId.replace("p", "") : "—"}</b></span>
          </div>
        )}
      </div>
      {d.inCount > 0 && d.onToggle && !d.compact && (
        <button className="nodrag absolute top-1/2 -translate-y-1/2 -left-2.5 h-5 min-w-5 px-1 rounded-full bg-surface border border-line text-[10px] text-muted hover:text-ink flex items-center gap-0.5 cursor-pointer shadow-sm"
          onClick={(e) => { e.stopPropagation(); d.onToggle!(a.id); }} title={d.isCollapsed ? "הרחב ענף" : "כווץ ענף"}>
          {d.isCollapsed ? <><Plus size={10} /><span className="mono">{d.inCount}</span></> : <Minus size={10} />}
        </button>
      )}
    </div>
  );
});
const nodeTypes = { arg: ArgNode };

export interface ArgGraphProps {
  args: Argument[]; edges: Edge[]; strengths: Record<string, number>; baseline?: Record<string, number>;
  selected?: string | null; onSelect?: (id: string | null) => void;
  selectedEdge?: string | null; onEdgeSelect?: (id: string | null) => void;
  removed?: Set<string>; dim?: Set<string>; highlightNodes?: Set<string>; highlightEdges?: Set<string>;
  showScores?: boolean; compact?: boolean; fitMinZoom?: number; collapsible?: boolean; layoutKey?: number;
  pulseIds?: Set<string>; pulseKey?: number; apiRef?: React.MutableRefObject<GraphApi | null>;
  approved?: Record<string, boolean>; critical?: string[]; edgeFilter?: "all" | "support" | "attack"; interactive?: boolean;
}

function Inner(p: ArgGraphProps) {
  const rf = useReactFlow();
  const compact = !!p.compact;
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const hidden = useMemo(() => {
    const h = new Set<string>();
    const feeders = (id: string) => {
      p.edges.filter((e) => e.target === id).forEach((e) => { if (!h.has(e.source)) { h.add(e.source); feeders(e.source); } });
    };
    collapsed.forEach((c) => feeders(c));
    return h;
  }, [collapsed, p.edges]);
  const visibleIds = useMemo(() => p.args.map((a) => a.id).filter((id) => !hidden.has(id)), [p.args, hidden]);
  const idKey = visibleIds.join(",");
  const positions = useMemo(() => layout(visibleIds, p.edges, compact), [idKey, compact, p.layoutKey]); // eslint-disable-line
  const [nodes, setNodes] = useState<RFNode[]>([]);

  const toggle = (id: string) => setCollapsed((c) => { const n = new Set(c); n.has(id) ? n.delete(id) : n.add(id); return n; });

  useEffect(() => {
    setNodes((prev) => {
      const prevPos: Record<string, { x: number; y: number }> = {};
      prev.forEach((n) => (prevPos[n.id] = n.position));
      return p.args.filter((a) => !hidden.has(a.id)).map((a) => ({
        id: a.id, type: "arg", position: positions[a.id] ?? prevPos[a.id] ?? { x: 0, y: 0 },
        draggable: p.interactive !== false,
        data: {
          arg: a, strength: p.strengths[a.id], delta: p.baseline && p.baseline[a.id] !== undefined && p.strengths[a.id] !== undefined ? p.strengths[a.id] - p.baseline[a.id] : undefined,
          showScores: p.showScores !== false, compact, selected: p.selected === a.id,
          dim: !!p.dim?.has(a.id) || (!!p.highlightNodes && p.highlightNodes.size > 0 && !p.highlightNodes.has(a.id)),
          removed: !!p.removed?.has(a.id), highlight: !!p.highlightNodes?.has(a.id) && p.selected !== a.id,
          pulse: !!p.pulseIds?.has(a.id), pulseKey: p.pulseKey ?? 0,
          inCount: p.edges.filter((e) => e.target === a.id).length, isCollapsed: collapsed.has(a.id),
          onToggle: p.collapsible ? toggle : undefined, approved: p.approved?.[a.id], critical: p.critical?.includes(a.id),
        } satisfies NodeData,
      }));
    });
  }, [p.args, p.strengths, p.baseline, p.selected, p.dim, p.removed, p.highlightNodes, p.showScores, positions, hidden, p.pulseIds, p.pulseKey, p.approved, p.critical, collapsed]); // eslint-disable-line

  const fit = () => rf.fitView({ padding: 0.06, duration: 350, minZoom: p.fitMinZoom ?? 0.2 });
  useEffect(() => { const t = setTimeout(fit, 80); return () => clearTimeout(t); }, [idKey, p.layoutKey, compact]); // eslint-disable-line
  // refit when the container changes size (sidebar collapse, fullscreen, window resize)
  const store = useStoreApi();
  useEffect(() => {
    const el = store.getState().domNode;
    if (!el || typeof ResizeObserver === "undefined") return;
    let t: ReturnType<typeof setTimeout> | undefined;
    const ro = new ResizeObserver(() => { clearTimeout(t); t = setTimeout(fit, 220); });
    ro.observe(el);
    return () => { ro.disconnect(); clearTimeout(t); };
  }, []); // eslint-disable-line

  useEffect(() => {
    if (!p.apiRef) return;
    p.apiRef.current = {
      zoomIn: () => rf.zoomIn({ duration: 200 }), zoomOut: () => rf.zoomOut({ duration: 200 }),
      fit: () => rf.fitView({ padding: 0.06, duration: 350 }),
      focus: (ids) => rf.fitView({ nodes: ids.map((id) => ({ id })), padding: 0.35, duration: 450, maxZoom: 1.25 }),
    };
  }, [rf, p.apiRef]);

  const rfEdges: RFEdge[] = useMemo(() => p.edges.filter((e) => !hidden.has(e.source) && !hidden.has(e.target)).map((e) => {
    const sup = e.type === "support";
    const color = sup ? "#16A34A" : "#DC2626";
    const hl = p.highlightEdges?.has(e.id);
    const anyHl = !!p.highlightEdges && p.highlightEdges.size > 0;
    const gone = p.removed?.has(e.source) || p.removed?.has(e.target);
    const filtered = p.edgeFilter && p.edgeFilter !== "all" && p.edgeFilter !== e.type;
    const dimmed = (anyHl && !hl) || p.dim?.has(e.source) || filtered;
    const sel = p.selectedEdge === e.id;
    return {
      id: e.id, source: e.source, target: e.target, selected: sel,
      style: { stroke: gone ? "#94A3B8" : color, strokeWidth: sel || hl ? 3.2 : compact ? 1.6 : 2, strokeDasharray: sup ? undefined : "6 4", opacity: gone ? 0.35 : dimmed ? 0.12 : 1 },
      markerEnd: { type: MarkerType.ArrowClosed, color: gone ? "#94A3B8" : color, width: 16, height: 16 },
      label: e.review && !compact && !gone ? "לבדיקה" : undefined,
      labelStyle: { fill: "#B45309", fontSize: 10, fontWeight: 700 },
      labelBgStyle: { fill: "#FEF3C7" }, labelBgPadding: [4, 2] as [number, number], labelBgBorderRadius: 4,
      animated: !!hl && !gone,
      interactionWidth: 14,
    };
  }), [p.edges, hidden, p.highlightEdges, p.removed, p.dim, p.selectedEdge, compact, p.edgeFilter]);

  return (
    <ReactFlow
      nodes={nodes} edges={rfEdges} nodeTypes={nodeTypes}
      onNodesChange={(ch: NodeChange[]) => setNodes((n) => applyNodeChanges(ch, n))}
      onNodeClick={(_, n) => { p.onSelect?.(n.id); p.onEdgeSelect?.(null); }}
      onEdgeClick={(_, e) => { p.onEdgeSelect?.(e.id); }}
      onPaneClick={() => { p.onSelect?.(null); p.onEdgeSelect?.(null); }}
      minZoom={0.2} maxZoom={2} fitView fitViewOptions={{ padding: 0.06, minZoom: p.fitMinZoom ?? 0.2 }} onInit={() => setTimeout(fit, 120)} proOptions={{ hideAttribution: true }}
      nodesConnectable={false} elementsSelectable={p.interactive !== false}
      panOnDrag={p.interactive !== false} zoomOnScroll={p.interactive !== false} zoomOnDoubleClick={false}
    >
      <Background variant={BackgroundVariant.Dots} gap={18} size={1.1} color="var(--line)" />
    </ReactFlow>
  );
}

export default function ArgGraph(p: ArgGraphProps) {
  return (
    <div className="w-full h-full ltr">
      <ReactFlowProvider><Inner {...p} /></ReactFlowProvider>
    </div>
  );
}

/** Lightweight SVG preview of the graph (dashboard / report). */
export function MiniGraph({ args, edges, strengths, height = 220 }: { args: Argument[]; edges: Edge[]; strengths: Record<string, number>; height?: number }) {
  const pos = useMemo(() => layout(args.map((a) => a.id), edges, true, "BT"), [args, edges]);
  const xs = Object.values(pos).map((p) => p.x), ys = Object.values(pos).map((p) => p.y);
  const W = Math.max(...xs) + SIZE.mini.w + 20, H = Math.max(...ys) + SIZE.mini.h + 20;
  const c = (id: string) => ({ x: pos[id].x + SIZE.mini.w / 2, y: pos[id].y + SIZE.mini.h / 2 });
  return (
    <svg viewBox={`-10 -10 ${W} ${H}`} className="w-full ltr" style={{ height }} preserveAspectRatio="xMidYMid meet">
      {edges.map((e) => {
        const a = c(e.source), b = c(e.target);
        return <line key={e.id} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={e.type === "support" ? "#16A34A" : "#DC2626"} strokeWidth={5} strokeDasharray={e.type === "attack" ? "14 10" : undefined} opacity={0.6} />;
      })}
      {args.map((a) => {
        const p = c(a.id);
        const r = a.id === ROOT ? 34 : 18 + (strengths[a.id] ?? 0.5) * 14;
        const col = a.id === ROOT ? "#0F172A" : SIDE_COLOR[a.side];
        return (
          <g key={a.id}>
            <circle cx={p.x} cy={p.y} r={r} fill="var(--surface)" stroke={col} strokeWidth={a.id === ROOT ? 7 : 5} />
            <text x={p.x} y={p.y + 7} textAnchor="middle" fontSize={a.id === ROOT ? 22 : 17} fontWeight={700} fill="var(--ink)" fontFamily="JetBrains Mono">{a.id}</text>
          </g>
        );
      })}
    </svg>
  );
}
