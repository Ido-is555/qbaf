import React, { useMemo } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MarkerType,
  Handle,
  Position,
} from "@xyflow/react";
import dagre from "dagre";

function ArgumentNode({ data, selected }) {
  const score = data.final_score ?? 0.5;
  const scoreClass =
    score >= 0.65 ? "score-high" : score <= 0.35 ? "score-low" : "score-mid";

  return (
    <div className={`arg-node ${selected ? "arg-node-selected" : ""}`}>
      <Handle type="target" position={Position.Bottom} />
      <div className="arg-node-header">
        <span className="arg-speaker">{data.speaker_he}</span>
        <span
          className={`arg-score ${scoreClass}`}
          title="ציון עוצמה סופי (DF-QuAD)"
        >
          {score.toFixed(2)}
        </span>
      </div>
      <div className="arg-claim">{data.claim_he}</div>
      <div className="arg-id">{data.id}</div>
      <Handle type="source" position={Position.Top} />
    </div>
  );
}

const nodeTypes = { argument: ArgumentNode };

function computeLayout(rawNodes, rawEdges) {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  // BT = Bottom-to-Top כך שהטענה המרכזית (a1) מופיעה למעלה כמו ב-4536-21.html
  g.setGraph({ rankdir: "BT", nodesep: 45, ranksep: 75 });

  const NODE_WIDTH = 240;
  const NODE_HEIGHT = 105;

  rawNodes.forEach((n) => {
    g.setNode(n.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
  });
  rawEdges.forEach((e) => {
    g.setEdge(e.source, e.target);
  });

  dagre.layout(g);

  const flowNodes = rawNodes.map((n) => {
    const pos = g.node(n.id);
    return {
      id: n.id,
      type: "argument",
      position: { x: pos.x - NODE_WIDTH / 2, y: pos.y - NODE_HEIGHT / 2 },
      data: n,
    };
  });

  const flowEdges = rawEdges.map((e, idx) => {
    const isSupport = e.type === "support";
    const color = isSupport ? "#2e8b57" : "#b22222";
    return {
      id: `e-${e.source}-${e.target}-${idx}`,
      source: e.source,
      target: e.target,
      label: isSupport ? "תמיכה" : "תקיפה",
      labelStyle: { fill: color, fontWeight: 700, fontSize: 12 },
      style: {
        stroke: color,
        strokeWidth: 2.5,
        strokeDasharray: isSupport ? undefined : "6 3",
      },
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color,
      },
      data: e,
    };
  });

  return { flowNodes, flowEdges };
}

export default function GraphView({ qbaf, onSelectNode, onSelectEdge }) {
  const { flowNodes, flowEdges } = useMemo(
    () => computeLayout(qbaf.nodes || [], qbaf.edges || []),
    [qbaf],
  );

  return (
    <div className="graph-container">
      <div className="graph-legend">
        <span>
          <i className="legend-line support" /> ירוק רציף = תמיכה
        </span>
        <span>
          <i className="legend-line attack" /> אדום מקווקו = תקיפה
        </span>
        <span>
          סמנטיקה: <strong>{qbaf.semantics}</strong> (ציון בסיס:{" "}
          {qbaf.default_base_score})
        </span>
      </div>
      <ReactFlow
        nodes={flowNodes}
        edges={flowEdges}
        nodeTypes={nodeTypes}
        fitView
        onNodeClick={(_, node) => onSelectNode(node.data)}
        onEdgeClick={(_, edge) => onSelectEdge(edge.data)}
      >
        <Background gap={18} color="#dde6ef" />
        <Controls />
      </ReactFlow>
    </div>
  );
}
