import { BaseEdge, getBezierPath, type EdgeProps } from '@xyflow/react'
import { memo } from 'react'
import { DIMMED_EDGE_OPACITY, EDGE_DASH, EDGE_STROKE, GRAPH_COLORS } from '../../constants/graphConfig'
import type { RelationFlowEdge } from '../../types/graph'

/**
 * A support (solid green) or attack (dashed red) relation, drawn from the influencing claim to the
 * claim it affects; the arrowhead marks the target. Its ends are spread along the card edge when
 * several relations meet there (data.sourceOffset / targetOffset).
 */
export const RelationEdge = memo(function RelationEdge(props: EdgeProps<RelationFlowEdge>) {
  const { id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, markerEnd, data } = props
  const [path] = getBezierPath({
    sourceX: sourceX + (data?.sourceOffset ?? 0),
    sourceY,
    sourcePosition,
    targetX: targetX + (data?.targetOffset ?? 0),
    targetY,
    targetPosition,
  })
  const type = data?.type
  const emphasis = data?.emphasis ?? 'normal'
  const color = (type && GRAPH_COLORS[type]) ?? GRAPH_COLORS.neutral

  return (
    <g
      data-relation-id={id}
      data-relation-type={type}
      data-emphasis={emphasis}
      style={{ opacity: emphasis === 'dimmed' ? DIMMED_EDGE_OPACITY : 1, transition: 'opacity 150ms' }}
    >
      {emphasis === 'selected' && <path d={path} fill="none" stroke={color} strokeOpacity={0.18} strokeWidth={12} />}
      <BaseEdge
        id={id}
        path={path}
        markerEnd={markerEnd}
        interactionWidth={24}
        style={{ stroke: color, strokeWidth: EDGE_STROKE[emphasis], strokeDasharray: type ? EDGE_DASH[type] : undefined }}
      />
    </g>
  )
})
