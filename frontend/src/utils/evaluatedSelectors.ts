import type { AnalysisSummary, EdgeType, Qbaf, QbafEvidence, Side } from '../types/qbaf'
import type { ReviewPageState, ReviewSession } from '../types/review'
import { isEvaluationCurrent } from './reviewSelectors'

/*
 * Read models for the pages after the review (graph, evidence, summary). They expose only the
 * /api/evaluate response of the current review draft: an outdated result (the draft changed after
 * it was computed) or the initial /api/analyze scores are never presented as recalculated.
 * All scores are the backend's; nothing is computed here.
 */

export interface EvaluatedAnalysis {
  analysisSessionId: string
  filename: string
  /** The analysed text, for evidence highlighting (offsets in code points; see utils/sourceReference.ts). */
  sourceText: string
  qbaf: Readonly<Qbaf>
  summary: Readonly<AnalysisSummary>
  receivedAt: string
}

export function getEvaluatedAnalysis(session: ReviewSession | null): EvaluatedAnalysis | null {
  if (!session || !isEvaluationCurrent(session)) return null
  const { response, receivedAt } = session.evaluated
  return {
    analysisSessionId: session.analysisSessionId,
    filename: session.filename,
    sourceText: session.sourceText,
    qbaf: response.qbaf,
    summary: response.summary,
    receivedAt,
  }
}

export interface GraphNodeModel {
  id: string
  side: Side
  /** The speaker as the extractor named them, when given. `side` is derived from it by the backend. */
  speaker?: string
  claim: string
  isRoot: boolean
  /** Base score used by the backend in this computation (uniform 0.5 by default). */
  baseScore: number
  /** DF-QuAD strength computed by the backend. */
  finalScore: number
  /** `weak` | `medium` | `strong` when the extractor supplied it; shown as given. */
  strengthLevel?: string
  evidence: Readonly<QbafEvidence>
  unclearReasons: readonly string[]
}

export interface GraphEdgeModel {
  id: string
  /** The supporting or attacking claim. */
  source: string
  /** The claim affected. */
  target: string
  type: EdgeType
}

export interface GraphModel {
  rootId: string
  nodes: GraphNodeModel[]
  edges: GraphEdgeModel[]
  isDag: boolean
  converged: boolean
}

/** Nodes and edges of an evaluated qbaf, in the shape a graph view needs. */
export function getGraphModel(qbaf: Readonly<Qbaf>): GraphModel {
  return {
    rootId: qbaf.root_id,
    nodes: qbaf.nodes.map((node) => ({
      id: node.id,
      side: node.side,
      speaker: typeof node.speaker_he === 'string' && node.speaker_he.trim() ? node.speaker_he : undefined,
      claim: node.claim_he,
      isRoot: node.is_root,
      baseScore: node.base_score,
      finalScore: node.final_score,
      strengthLevel: typeof node.strength_level === 'string' && node.strength_level.trim() ? node.strength_level : undefined,
      evidence: node.evidence,
      unclearReasons: node.unclear_reasons,
    })),
    edges: qbaf.edges.map(({ id, source, target, type }) => ({ id, source, target, type })),
    isDag: qbaf.is_dag,
    converged: qbaf.converged,
  }
}

export type EvaluatedGraph = EvaluatedAnalysis & { graph: GraphModel }

/**
 * What the graph page can show. Before a current evaluation exists it says which workflow step is
 * missing; a result computed for an earlier draft is reported as `stale`, never shown as current.
 */
export type GraphPageState =
  | Exclude<ReviewPageState, { kind: 'ready' }>
  | { kind: 'not-evaluated' }
  | { kind: 'evaluating' }
  | { kind: 'stale' }
  | { kind: 'ready'; evaluated: EvaluatedGraph }

export function getGraphPageState(review: ReviewPageState): GraphPageState {
  if (review.kind !== 'ready') return review
  const { session } = review
  const evaluated = getEvaluatedAnalysis(session)
  if (evaluated) return { kind: 'ready', evaluated: { ...evaluated, graph: getGraphModel(evaluated.qbaf) } }
  if (session.evaluation.status === 'submitting') return { kind: 'evaluating' }
  return session.evaluated ? { kind: 'stale' } : { kind: 'not-evaluated' }
}
