import { BaseEdge, EdgeLabelRenderer, type Edge, type EdgeProps } from '@xyflow/react'
import { RELATION_TYPE_DISPLAY } from '../../constants/reviewConfig'
import type { EdgeType } from '../../types/qbaf'
import { cn } from '../../utils/cn'

interface Point {
  x: number
  y: number
}

/** `via`: points the line must pass through, so that it goes around claims instead of behind them. */
export type RelationEdgeType = Edge<{ kind: EdgeType; via: Point[] }, 'relation'>

/** Curves that leave and enter every point horizontally. */
function curveThrough(points: Point[]): string {
  return points.slice(1).reduce((path, point, index) => {
    const from = points[index]
    const middle = (from.x + point.x) / 2
    return `${path} C ${middle},${from.y} ${middle},${point.y} ${point.x},${point.y}`
  }, `M ${points[0].x},${points[0].y}`)
}

export function RelationEdge({ sourceX, sourceY, targetX, targetY, data, style, markerEnd }: EdgeProps<RelationEdgeType>) {
  const via = data?.via ?? []
  const kind = data?.kind ?? 'support'
  const points = [{ x: sourceX, y: sourceY }, ...via, { x: targetX, y: targetY }]
  // The label sits on the first stretch, near the claim that supports or attacks.
  const label = { x: (points[0].x + points[1].x) / 2, y: (points[0].y + points[1].y) / 2 }

  return (
    <>
      <BaseEdge path={curveThrough(points)} style={style} markerEnd={markerEnd} />
      <EdgeLabelRenderer>
        <span
          dir="rtl"
          className={cn('absolute rounded bg-surface px-1 text-xs font-semibold', RELATION_TYPE_DISPLAY[kind].text)}
          style={{ transform: `translate(-50%, -50%) translate(${label.x}px, ${label.y}px)` }}
        >
          {kind === 'support' ? 'תומכת' : 'תוקפת'}
        </span>
      </EdgeLabelRenderer>
    </>
  )
}
