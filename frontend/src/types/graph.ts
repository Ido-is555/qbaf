import type { Edge, Node } from '@xyflow/react'
import type { EdgeType, QbafIssue, QuoteStatus } from './qbaf'
import type { GraphEdgeModel, GraphNodeModel } from '../utils/evaluatedSelectors'
import type { QuoteHighlight } from '../utils/sourceReference'

/*
 * View types of the argument graph. They wrap the evaluated read model (utils/evaluatedSelectors.ts)
 * for React Flow; they hold no data of their own beyond view state (positions, selection).
 */

/** The backend's quote check together with whether its position can be marked in the document. */
export interface EvidenceCheck {
  status: QuoteStatus
  highlight: QuoteHighlight
}

export type ArgumentNodeData = {
  argument: GraphNodeModel
  evidence: EvidenceCheck
  /** Backend issues that name this claim. */
  issues: readonly QbafIssue[]
  /** qbaf.converged: false marks every score of this result as unreliable. */
  converged: boolean
}

export type ArgumentFlowNode = Node<ArgumentNodeData, 'argument'>

/** How an edge is drawn relative to the current selection. */
export type EdgeEmphasis = 'normal' | 'selected' | 'related' | 'dimmed'

export type RelationEdgeData = {
  relation: GraphEdgeModel
  type: EdgeType
  emphasis: EdgeEmphasis
  /**
   * Horizontal shifts of the line's ends along the card edge, so several arrows reaching the same
   * side of one card do not end on the same point. Drawing only; the ends stay on the right cards.
   */
  sourceOffset: number
  targetOffset: number
}

export type RelationFlowEdge = Edge<RelationEdgeData, 'relation'>

export type GraphSelection = { kind: 'node'; id: string } | { kind: 'edge'; id: string } | null

/** Relations of one claim, as the backend returned them (source influences target). */
export interface NodeRelations {
  /** Claims that support this claim (incoming support). */
  supporters: GraphEdgeModel[]
  /** Claims that attack this claim (incoming attack). */
  attackers: GraphEdgeModel[]
  /** Claims this claim supports or attacks (outgoing). */
  influences: GraphEdgeModel[]
}

/** What the current selection emphasises in the graph. */
export interface GraphHighlight {
  selection: GraphSelection
  /** Claims connected to the selected claim, or the ends of the selected relation. */
  relatedNodeIds: ReadonlySet<string>
  /** Relations into and out of the selected claim. */
  relatedEdgeIds: ReadonlySet<string>
}
