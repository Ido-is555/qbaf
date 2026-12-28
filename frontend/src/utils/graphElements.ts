import { MarkerType, type XYPosition } from '@xyflow/react'
import { PREVIEW_MAX_CHARS } from '../constants/documentConfig'
import { ARROW_SIZE, EDGE_PORT_SPACING, GRAPH_COLORS } from '../constants/graphConfig'
import { RELATION_TYPE_DISPLAY } from '../constants/reviewConfig'
import type {
  ArgumentFlowNode,
  EdgeEmphasis,
  EvidenceCheck,
  GraphHighlight,
  GraphSelection,
  NodeRelations,
  RelationFlowEdge,
} from '../types/graph'
import type { QbafEvidence, QbafIssue } from '../types/qbaf'
import type { GraphEdgeModel, GraphModel } from './evaluatedSelectors'
import { nodeSize } from './graphLayout'
import { resolveQuoteHighlight } from './sourceReference'

/*
 * Mapping of the evaluated graph to React Flow elements, and lookups the graph views share.
 * One node per backend node and one edge per backend edge, in the backend's direction
 * (source influences target). Nothing is added, merged, dropped or reversed.
 */

/** The backend's quote check, and whether its position is exactly the quote (utils/sourceReference.ts). */
export function checkEvidence(sourceText: string, evidence: Readonly<QbafEvidence>): EvidenceCheck {
  const highlight =
    evidence.quote_status === 'found'
      ? resolveQuoteHighlight(sourceText, evidence.quote_he, evidence.start, evidence.end, PREVIEW_MAX_CHARS)
      : ({ kind: 'none' } as const)
  return { status: evidence.quote_status, highlight }
}

/** Backend issues that name a claim. */
export function issuesForNode(issues: readonly QbafIssue[], id: string): QbafIssue[] {
  return issues.filter((issue) => issue.node_ids.includes(id))
}

/** Backend issues about a relation: those naming its exact edge, or both of its claims. */
export function issuesForEdge(issues: readonly QbafIssue[], edge: GraphEdgeModel): QbafIssue[] {
  return issues.filter((issue) =>
    issue.edge
      ? issue.edge.source === edge.source && issue.edge.target === edge.target
      : issue.node_ids.includes(edge.source) && issue.node_ids.includes(edge.target),
  )
}

export function toArgumentNodes(
  graph: GraphModel,
  positions: ReadonlyMap<string, XYPosition>,
  sourceText: string,
  issues: readonly QbafIssue[],
): ArgumentFlowNode[] {
  return graph.nodes.map((argument) => {
    const size = nodeSize(argument.isRoot)
    return {
      id: argument.id,
      type: 'argument',
      position: positions.get(argument.id) ?? { x: 0, y: 0 },
      width: size.width,
      height: size.height,
      // The root claim is drawn above the relations that run into it.
      zIndex: argument.isRoot ? 1 : 0,
      ariaLabel: `טענה ${argument.id}${argument.isRoot ? ', הטענה המרכזית' : ''}: ${argument.claim}`,
      connectable: false,
      deletable: false,
      data: {
        argument,
        evidence: checkEvidence(sourceText, argument.evidence),
        issues: issuesForNode(issues, argument.id),
        converged: graph.converged,
      },
    }
  })
}

/**
 * Flow-edge ids. The backend's edge id is used; a repeated id (not expected from the backend) gets a
 * suffix so that both relations are still drawn.
 */
export function flowEdgeIds(graph: GraphModel): string[] {
  const seen = new Map<string, number>()
  return graph.edges.map((edge) => {
    const count = seen.get(edge.id) ?? 0
    seen.set(edge.id, count + 1)
    return count === 0 ? edge.id : `${edge.id}#${count + 1}`
  })
}

/**
 * React Flow edges. Each leaves its source card on the side facing its target and enters the target
 * on the side facing the source, judged from the current positions, so an arrow that runs against the
 * layout (in a cycle or out of the root) still ends at its real target.
 */
export function toRelationEdges(
  graph: GraphModel,
  ids: readonly string[],
  centers: ReadonlyMap<string, XYPosition>,
  highlight: GraphHighlight,
): RelationFlowEdge[] {
  const ports = edgePorts(graph, centers)
  return graph.edges.map((relation, index) => {
    const id = ids[index]
    const { upward, sourceOffset, targetOffset } = ports[index]
    const emphasis = edgeEmphasis(id, highlight)
    const color = GRAPH_COLORS[relation.type] ?? GRAPH_COLORS.neutral
    const label = RELATION_TYPE_DISPLAY[relation.type]?.label ?? 'קשר'
    return {
      id,
      type: 'relation',
      source: relation.source,
      target: relation.target,
      sourceHandle: upward ? 'top' : 'bottom',
      targetHandle: upward ? 'bottom' : 'top',
      selected: emphasis === 'selected',
      deletable: false,
      zIndex: emphasis === 'selected' || emphasis === 'related' ? 2 : 0,
      markerEnd: { type: MarkerType.ArrowClosed, color, width: ARROW_SIZE, height: ARROW_SIZE, markerUnits: 'userSpaceOnUse' },
      ariaLabel: `${label} מטענה ${relation.source} אל טענה ${relation.target}`,
      data: { relation, type: relation.type, emphasis, sourceOffset, targetOffset },
    }
  })
}

interface EdgePort {
  /** The source is below (or level with) its target, so the line runs up into the target's bottom. */
  upward: boolean
  sourceOffset: number
  targetOffset: number
}

/**
 * Which side of each card an edge uses, and where along that side. Edges sharing one side of a card
 * are spread across it in the order of the cards at their other end, so their lines do not cross
 * there and their arrowheads do not overlap.
 */
function edgePorts(graph: GraphModel, centers: ReadonlyMap<string, XYPosition>): EdgePort[] {
  const width = new Map(graph.nodes.map((node) => [node.id, nodeSize(node.isRoot).width]))
  const ports: EdgePort[] = graph.edges.map((edge) => ({
    upward: (centers.get(edge.source)?.y ?? 0) >= (centers.get(edge.target)?.y ?? 0),
    sourceOffset: 0,
    targetOffset: 0,
  }))

  const spread = (end: 'source' | 'target') => {
    const groups = new Map<string, number[]>()
    graph.edges.forEach((edge, index) => {
      const key = `${edge[end]}|${ports[index].upward}`
      groups.set(key, [...(groups.get(key) ?? []), index])
    })
    for (const indexes of groups.values()) {
      if (indexes.length < 2) continue
      const other = end === 'source' ? 'target' : 'source'
      indexes.sort((a, b) => (centers.get(graph.edges[a][other])?.x ?? 0) - (centers.get(graph.edges[b][other])?.x ?? 0))
      const cardWidth = width.get(graph.edges[indexes[0]][end]) ?? 0
      const step = Math.min(EDGE_PORT_SPACING, (cardWidth - 48) / (indexes.length - 1))
      indexes.forEach((edgeIndex, position) => {
        const offset = (position - (indexes.length - 1) / 2) * step
        if (end === 'source') ports[edgeIndex].sourceOffset = offset
        else ports[edgeIndex].targetOffset = offset
      })
    }
  }
  spread('source')
  spread('target')
  return ports
}

function edgeEmphasis(id: string, highlight: GraphHighlight): EdgeEmphasis {
  const { selection, relatedEdgeIds } = highlight
  if (!selection) return 'normal'
  if (selection.kind === 'edge') return selection.id === id ? 'selected' : 'dimmed'
  return relatedEdgeIds.has(id) ? 'related' : 'dimmed'
}

/** Incoming support, incoming attack and outgoing relations of a claim, in backend order. */
export function getNodeRelations(graph: GraphModel, id: string): NodeRelations {
  return {
    supporters: graph.edges.filter((edge) => edge.target === id && edge.type === 'support'),
    attackers: graph.edges.filter((edge) => edge.target === id && edge.type === 'attack'),
    influences: graph.edges.filter((edge) => edge.source === id),
  }
}

const NO_IDS: ReadonlySet<string> = new Set()

export function getGraphHighlight(graph: GraphModel, ids: readonly string[], selection: GraphSelection): GraphHighlight {
  if (!selection) return { selection, relatedNodeIds: NO_IDS, relatedEdgeIds: NO_IDS }
  if (selection.kind === 'edge') {
    const edge = graph.edges[ids.indexOf(selection.id)]
    return { selection, relatedNodeIds: new Set(edge ? [edge.source, edge.target] : []), relatedEdgeIds: new Set([selection.id]) }
  }
  const relatedNodeIds = new Set<string>()
  const relatedEdgeIds = new Set<string>()
  graph.edges.forEach((edge, index) => {
    if (edge.source !== selection.id && edge.target !== selection.id) return
    relatedEdgeIds.add(ids[index])
    relatedNodeIds.add(edge.source === selection.id ? edge.target : edge.source)
  })
  return { selection, relatedNodeIds, relatedEdgeIds }
}
