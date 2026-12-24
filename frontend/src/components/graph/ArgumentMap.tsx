import '@xyflow/react/dist/style.css'
import {
  Background,
  Controls,
  MarkerType,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
} from '@xyflow/react'
import { useEffect, useMemo, useRef } from 'react'
import type { Qbaf } from '../../types/qbaf'
import { claimsReachingRoot, type GraphLayout } from '../../utils/graphLayout'
import { ClaimNode, type ClaimNodeType } from './ClaimNode'
import { RelationEdge, type RelationEdgeType } from './RelationEdge'

const NODE_TYPES = { claim: ClaimNode }
const EDGE_TYPES = { relation: RelationEdge }
const FIT_VIEW = { padding: '20px', maxZoom: 1 } as const
const ARIA_LABELS = {
  'controls.ariaLabel': 'פקדי תצוגה',
  'controls.zoomIn.ariaLabel': 'הגדלה',
  'controls.zoomOut.ariaLabel': 'הקטנה',
  'controls.fitView.ariaLabel': 'התאמת המפה לחלון',
}

interface ArgumentMapProps {
  qbaf: Readonly<Qbaf>
  layout: GraphLayout
  selectedId: string | null
  onSelect: (id: string | null) => void
}

export function ArgumentMap(props: ArgumentMapProps) {
  return (
    <ReactFlowProvider>
      <MapCanvas {...props} />
    </ReactFlowProvider>
  )
}

function MapCanvas({ qbaf, layout, selectedId, onSelect }: ArgumentMapProps) {
  const reachesRoot = useMemo(() => claimsReachingRoot(qbaf.edges, qbaf.root_id), [qbaf])
  const canvasRef = useFitOnResize()

  const nodes: ClaimNodeType[] = qbaf.nodes.flatMap((claim) => {
    const position = layout.positions.get(claim.id)
    if (!position) return []
    return [
      {
        id: claim.id,
        type: 'claim',
        position,
        data: { claim, selected: claim.id === selectedId, dimmed: !reachesRoot.has(claim.id) && claim.id !== selectedId, onSelect },
      },
    ]
  })

  const edges: RelationEdgeType[] = qbaf.edges.map((edge) => {
    const support = edge.type === 'support'
    const color = support ? 'var(--color-support)' : 'var(--color-attack)'
    const related = selectedId !== null && (edge.source === selectedId || edge.target === selectedId)
    return {
      id: edge.id,
      source: edge.source,
      target: edge.target,
      type: 'relation',
      data: { kind: edge.type, via: layout.detours.get(edge.id) ?? [] },
      markerEnd: { type: MarkerType.ArrowClosed, color, width: 18, height: 18 },
      style: { stroke: color, strokeWidth: related ? 3 : 1.75, strokeDasharray: support ? undefined : '6 4' },
    }
  })

  return (
    // The canvas computes positions left to right; each claim sets its own Hebrew direction.
    <div ref={canvasRef} dir="ltr" className="h-full w-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        fitView
        fitViewOptions={FIT_VIEW}
        minZoom={0.2}
        maxZoom={1.75}
        nodesDraggable={false}
        nodesConnectable={false}
        nodesFocusable={false}
        edgesFocusable={false}
        elementsSelectable={false}
        ariaLabelConfig={ARIA_LABELS}
        onPaneClick={() => onSelect(null)}
      >
        <Background gap={20} color="var(--color-border)" />
        <Controls showInteractive={false} fitViewOptions={FIT_VIEW} position="bottom-left" />
      </ReactFlow>
    </div>
  )
}

/** Keeps the whole map visible when the canvas changes size, e.g. on entering full screen. */
function useFitOnResize() {
  const ref = useRef<HTMLDivElement>(null)
  const { fitView } = useReactFlow()
  useEffect(() => {
    const element = ref.current
    if (!element) return
    let frame = 0
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame)
      // One frame later, so that React Flow has measured the new size as well.
      frame = requestAnimationFrame(() => void fitView(FIT_VIEW))
    })
    observer.observe(element)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [fitView])
  return ref
}
