import React, { useMemo, useState } from "react";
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

const NODE_WIDTH = 240;
const NODE_HEIGHT = 105;

// נרמול טקסט לחיפוש (ללא תלות באותיות גדולות/קטנות ורווחים בקצוות)
function normalize(value) {
  return (value ?? "").toString().toLowerCase().trim();
}

function nodeMatches(node, q) {
  return [node.claim_he, node.speaker_he, node.id].some((field) =>
    normalize(field).includes(q),
  );
}

// הדגשת המחרוזת שנמצאה בתוך טקסט התוצאה
function HighlightMatch({ text, q }) {
  const str = (text ?? "").toString();
  const idx = q ? str.toLowerCase().indexOf(q) : -1;
  if (idx === -1) return str;
  return (
    <>
      {str.slice(0, idx)}
      <mark>{str.slice(idx, idx + q.length)}</mark>
      {str.slice(idx + q.length)}
    </>
  );
}

function computeLayout(rawNodes, rawEdges) {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  // BT = Bottom-to-Top כך שהטענה המרכזית (a1) מופיעה למעלה כמו ב-4536-21.html
  g.setGraph({ rankdir: "BT", nodesep: 45, ranksep: 75 });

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

export default function GraphView({
  qbaf,
  selectedNodeId,
  onSelectNode,
  onSelectEdge,
}) {
  const [query, setQuery] = useState("");
  const [resultsOpen, setResultsOpen] = useState(false);
  const [flowInstance, setFlowInstance] = useState(null);

  const { flowNodes, flowEdges } = useMemo(
    () => computeLayout(qbaf.nodes || [], qbaf.edges || []),
    [qbaf],
  );

  const q = normalize(query);

  const matches = useMemo(
    () => (q ? (qbaf.nodes || []).filter((n) => nodeMatches(n, q)) : []),
    [qbaf, q],
  );

  // סימון חזותי בלבד: הדגשת טענות שנמצאו, עמעום השאר וסימון הטענה הנבחרת
  const displayNodes = useMemo(() => {
    const matchIds = new Set(matches.map((n) => n.id));
    return flowNodes.map((n) => ({
      ...n,
      selected: n.id === selectedNodeId,
      className: q
        ? matchIds.has(n.id)
          ? "search-hit"
          : "search-dim"
        : undefined,
    }));
  }, [flowNodes, matches, q, selectedNodeId]);

  function focusNode(node) {
    onSelectNode(node);
    setResultsOpen(false);
    const flowNode = flowNodes.find((n) => n.id === node.id);
    if (flowInstance && flowNode) {
      flowInstance.setCenter(
        flowNode.position.x + NODE_WIDTH / 2,
        flowNode.position.y + NODE_HEIGHT / 2,
        { zoom: Math.max(flowInstance.getZoom(), 1), duration: 500 },
      );
    }
  }

  function handleSearchKeyDown(e) {
    if (e.key === "Enter" && matches.length > 0) {
      e.preventDefault();
      focusNode(matches[0]);
    } else if (e.key === "Escape") {
      setQuery("");
      setResultsOpen(false);
    }
  }

  return (
    <div className="graph-container">
      <div className="graph-search">
        <div className="search-field">
          <input
            type="search"
            className="search-input"
            placeholder="חיפוש טענה לפי מילה, דובר או מזהה..."
            aria-label="חיפוש טענה בגרף"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setResultsOpen(true);
            }}
            onFocus={() => setResultsOpen(true)}
            onBlur={() => setResultsOpen(false)}
            onKeyDown={handleSearchKeyDown}
          />
          {q && (
            <span className="search-count">
              {matches.length === 0
                ? "לא נמצאו טענות"
                : `${matches.length} טענות נמצאו`}
            </span>
          )}
        </div>

        {resultsOpen && q && matches.length > 0 && (
          <ul className="search-results" role="listbox">
            {matches.map((n) => (
              <li
                key={n.id}
                role="option"
                aria-selected={n.id === selectedNodeId}
                // onMouseDown כדי שהבחירה תתבצע לפני איבוד הפוקוס משדה החיפוש
                onMouseDown={(e) => {
                  e.preventDefault();
                  focusNode(n);
                }}
              >
                <div className="search-result-meta">
                  <span className="arg-speaker">
                    <HighlightMatch text={n.speaker_he} q={q} />
                  </span>
                  <span className="arg-id">
                    <HighlightMatch text={n.id} q={q} />
                  </span>
                </div>
                <div className="search-result-claim">
                  <HighlightMatch text={n.claim_he} q={q} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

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
        nodes={displayNodes}
        edges={flowEdges}
        nodeTypes={nodeTypes}
        fitView
        onInit={setFlowInstance}
        onNodeClick={(_, node) => onSelectNode(node.data)}
        onEdgeClick={(_, edge) => onSelectEdge(edge.data)}
      >
        <Background gap={18} color="#dde6ef" />
        <Controls />
      </ReactFlow>
    </div>
  );
}
