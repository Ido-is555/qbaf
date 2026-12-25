import dagre from '@dagrejs/dagre'
import type { XYPosition } from '@xyflow/react'
import { GRAPH_LAYOUT, NODE_SIZE } from '../constants/graphConfig'
import type { GraphModel } from './evaluatedSelectors'

export function nodeSize(isRoot: boolean) {
  return isRoot ? NODE_SIZE.root : NODE_SIZE.argument
}

/**
 * Automatic layout of the evaluated graph with Dagre: the top-left corner of every node card.
 *
 * Layout only. Every node is placed, including claims with no relations, and every relation is laid
 * out in its own direction. Dagre may treat an edge as reversed while ranking a cycle; that affects
 * only positions, never the edges that are drawn.
 */
export function computeGraphLayout(graph: GraphModel): Map<string, XYPosition> {
  const layout = new dagre.graphlib.Graph()
  layout.setGraph({ ...GRAPH_LAYOUT, marginx: 0, marginy: 0 })
  layout.setDefaultEdgeLabel(() => ({}))

  for (const node of graph.nodes) layout.setNode(node.id, { ...nodeSize(node.isRoot) })
  for (const edge of graph.edges) {
    if (layout.hasNode(edge.source) && layout.hasNode(edge.target)) layout.setEdge(edge.source, edge.target)
  }

  dagre.layout(layout)

  const positions = new Map<string, XYPosition>()
  for (const node of graph.nodes) {
    const placed = layout.node(node.id) as { x: number; y: number; width: number; height: number }
    positions.set(node.id, { x: placed.x - placed.width / 2, y: placed.y - placed.height / 2 })
  }
  return positions
}
