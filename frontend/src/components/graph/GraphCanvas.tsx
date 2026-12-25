import {
  Background,
  BackgroundVariant,
  MiniMap,
  ReactFlow,
  type EdgeChangeset,
  type EdgeTypes,
  type NodeChangeset,
  type NodeTypes,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { FLOW_ARIA_LABELS, GRAPH_COLORS, MINIMAP_SIZE } from '../../constants/graphConfig'
import type { ArgumentFlowNode, GraphHighlight, RelationFlowEdge } from '../../types/graph'
import { ArgumentNode } from './ArgumentNode'
import { GraphHighlightContext } from './graphHighlightContext'
import { RelationEdge } from './RelationEdge'

const NODE_TYPES: NodeTypes = { argument: ArgumentNode }
const EDGE_TYPES: EdgeTypes = { relation: RelationEdge }

interface GraphCanvasProps {
  nodes: ArgumentFlowNode[]
  edges: RelationFlowEdge[]
  highlight: GraphHighlight
  onNodesChange: (changes: NodeChangeset<ArgumentFlowNode>) => void
  onEdgesChange: (changes: EdgeChangeset<RelationFlowEdge>) => void
  /** React Flow's onMoveStart; the event is null for programmatic moves. */
  onMoveStart: (event: unknown) => void
  /** Ref callback observing the canvas size (hooks/useAutoFit.ts). */
  containerRef: (element: HTMLDivElement | null) => void
  /** Sets the first view once the canvas is ready (hooks/useAutoFit.ts). */
  onInit: () => void
}

function minimapColor(node: ArgumentFlowNode): string {
  return GRAPH_COLORS[node.data.argument.side] ?? GRAPH_COLORS.unknown
}

/**
 * The React Flow canvas. Read-only as to the QBAF: nothing can be connected, reconnected or
 * deleted. Cards can be dragged; that moves them on screen only.
 *
 * The canvas itself runs left to right (React Flow's coordinates are physical); the cards and
 * panels inside it are Hebrew and right to left.
 */
export function GraphCanvas({ nodes, edges, highlight, onNodesChange, onEdgesChange, onMoveStart, containerRef, onInit }: GraphCanvasProps) {
  return (
    <GraphHighlightContext value={highlight}>
      <div ref={containerRef} dir="ltr" className="relative h-full w-full" data-testid="graph-canvas">
        <ReactFlow<ArgumentFlowNode, RelationFlowEdge>
          nodes={nodes}
          edges={edges}
          nodeTypes={NODE_TYPES}
          edgeTypes={EDGE_TYPES}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onMoveStart={onMoveStart}
          onInit={onInit}
          minZoom={0.15}
          maxZoom={2}
          nodesConnectable={false}
          edgesReconnectable={false}
          deleteKeyCode={null}
          selectionKeyCode={null}
          multiSelectionKeyCode={null}
          selectionOnDrag={false}
          zoomOnDoubleClick={false}
          ariaLabelConfig={FLOW_ARIA_LABELS}
        >
          <Background variant={BackgroundVariant.Dots} gap={20} size={1.2} color="#cbd5e1" />
          <MiniMap<ArgumentFlowNode>
            position="bottom-left"
            pannable
            zoomable
            nodeColor={minimapColor}
            nodeStrokeWidth={0}
            nodeBorderRadius={6}
            maskColor="rgb(241 245 249 / 0.7)"
            className="m-3! overflow-hidden rounded-lg border border-border bg-surface! shadow-card"
            style={MINIMAP_SIZE}
          />
        </ReactFlow>
      </div>
    </GraphHighlightContext>
  )
}
