import dagre from '@dagrejs/dagre'
import type { QbafEdge, QbafNode } from '../types/qbaf'

export const NODE_WIDTH = 248
export const NODE_HEIGHT = 116

export interface GraphLayout {
  positions: Map<string, { x: number; y: number }>
  /** For relations that skip a column: the points that lead them around the claims in between. */
  detours: Map<string, { x: number; y: number }[]>
  /** Claims without any relation. Listed beside the map, since they have no place in it. */
  isolated: QbafNode[]
}

/** Places claims in columns: arguments on the left, flowing to the central claim on the right. */
export function layoutGraph(nodes: QbafNode[], edges: QbafEdge[]): GraphLayout {
  const linked = new Set(edges.flatMap((edge) => [edge.source, edge.target]))
  const placed = nodes.filter((node) => node.is_root || linked.has(node.id))

  const graph = new dagre.graphlib.Graph()
  graph.setGraph({ rankdir: 'LR', nodesep: 24, ranksep: 80, edgesep: 28, marginx: 8, marginy: 8 })
  graph.setDefaultEdgeLabel(() => ({}))
  for (const node of placed) graph.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT })
  for (const edge of edges) graph.setEdge(edge.source, edge.target)
  dagre.layout(graph)

  const positions = new Map(
    placed.map((node) => {
      const { x, y } = graph.node(node.id) as { x: number; y: number }
      return [node.id, { x: x - NODE_WIDTH / 2, y: y - NODE_HEIGHT / 2 }]
    }),
  )
  const detours = new Map(
    edges.map((edge) => {
      const { points } = graph.edge(edge.source, edge.target) as { points: { x: number; y: number }[] }
      // Without the two ends, a relation between neighbouring columns has a single middle point.
      const inner = points.slice(1, -1)
      return [edge.id, inner.length > 1 ? inner : []]
    }),
  )
  return { positions, detours, isolated: nodes.filter((node) => !positions.has(node.id)) }
}

/** Claims with a path of relations to the central claim, including the central claim itself. */
export function claimsReachingRoot(edges: QbafEdge[], rootId: string): Set<string> {
  const reached = new Set([rootId])
  const queue = [rootId]
  while (queue.length > 0) {
    const target = queue.pop()
    for (const edge of edges) {
      if (edge.target === target && !reached.has(edge.source)) {
        reached.add(edge.source)
        queue.push(edge.source)
      }
    }
  }
  return reached
}
