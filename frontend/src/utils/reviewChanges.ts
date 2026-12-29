import type { AnalysisResponse, QbafEdge, QbafNode } from '../types/qbaf'
import type { ReviewEdge, ReviewEntityType, ReviewNode, ReviewSession } from '../types/review'

/**
 * The fields a reviewer can edit. Claim ids, the root claim, scores and quote positions are never
 * editable: ids stay stable, and scores and positions are recomputed by the backend.
 */
export const EDITABLE_FIELDS = {
  claim: ['claim_he', 'side', 'quote_he'],
  relation: ['source', 'target', 'type'],
} as const satisfies Record<ReviewEntityType, readonly string[]>

export type ClaimFields = Pick<ReviewNode, (typeof EDITABLE_FIELDS.claim)[number]>
export type RelationFields = Pick<ReviewEdge, (typeof EDITABLE_FIELDS.relation)[number]>
export interface EditableFields {
  claim: ClaimFields
  relation: RelationFields
}

export interface ReviewStartInput {
  analysisSessionId: string
  filename: string
  sourceText: string
  /** Validated and frozen /api/analyze response. */
  result: Readonly<AnalysisResponse>
  /** When a saved analysis was already reviewed: its graph is the approved one and is current. */
  reviewedAt?: string | null
}

/**
 * Starts a review of an analysis response. Every item starts pending, or approved when the saved
 * analysis was already reviewed; values are copied as received.
 */
export function createReviewSession({ analysisSessionId, filename, sourceText, result, reviewedAt }: ReviewStartInput): ReviewSession {
  const meta = (originalIndex: number) => ({ origin: 'extracted', reviewStatus: reviewedAt ? 'approved' : 'pending', originalIndex }) as const
  return {
    analysisSessionId,
    filename,
    sourceText,
    original: result,
    rootId: result.qbaf.root_id,
    items: {
      claim: result.qbaf.nodes.map((node, index) => ({
        id: node.id,
        claim_he: node.claim_he,
        side: node.side,
        quote_he: node.evidence.quote_he,
        ...meta(index),
      })),
      relation: result.qbaf.edges.map((edge, index) => ({
        id: edge.id,
        source: edge.source,
        target: edge.target,
        type: edge.type,
        ...meta(index),
      })),
    },
    changes: [],
    evaluation: { status: 'idle' },
    evaluated: reviewedAt ? { response: result, draftRevision: 0, receivedAt: reviewedAt } : null,
  }
}

/** The received node or edge an extracted item comes from. */
export function findOriginalNode(session: ReviewSession, item: ReviewNode): Readonly<QbafNode> | undefined {
  return item.originalIndex === undefined ? undefined : session.original.qbaf.nodes[item.originalIndex]
}

export function findOriginalEdge(session: ReviewSession, item: ReviewEdge): Readonly<QbafEdge> | undefined {
  return item.originalIndex === undefined ? undefined : session.original.qbaf.edges[item.originalIndex]
}

/** The editable fields of a received record, in review form. */
function originalFields(session: ReviewSession, entityType: ReviewEntityType, item: ReviewNode | ReviewEdge) {
  if (entityType === 'claim') {
    const node = findOriginalNode(session, item as ReviewNode)
    return node && { claim_he: node.claim_he, side: node.side, quote_he: node.evidence.quote_he }
  }
  const edge = findOriginalEdge(session, item as ReviewEdge)
  return edge && { source: edge.source, target: edge.target, type: edge.type }
}

/** Editable fields whose values differ, with the values before and after; null when none differ. */
export function diffFields(
  entityType: ReviewEntityType,
  before: object,
  after: object,
): { before: Record<string, unknown>; after: Record<string, unknown> } | null {
  const diff = { before: {} as Record<string, unknown>, after: {} as Record<string, unknown> }
  for (const field of EDITABLE_FIELDS[entityType]) {
    const a = (before as Record<string, unknown>)[field]
    const b = (after as Record<string, unknown>)[field]
    if (a !== b) {
      diff.before[field] = a
      diff.after[field] = b
    }
  }
  return Object.keys(diff.after).length > 0 ? diff : null
}

/** Whether an extracted item now differs from the analysis response (derived, so undoing an edit clears it). */
export function isModified(session: ReviewSession, entityType: ReviewEntityType, item: ReviewNode | ReviewEdge): boolean {
  if (item.origin !== 'extracted') return false
  const original = originalFields(session, entityType, item)
  return original ? diffFields(entityType, original, item) !== null : false
}

/** Whether a claim's quote differs from the one the backend checked, so its quote status is outdated. */
export function isQuoteEdited(session: ReviewSession, node: ReviewNode): boolean {
  const original = findOriginalNode(session, node)
  return node.origin === 'manual' ? node.quote_he.trim() !== '' : original !== undefined && original.evidence.quote_he !== node.quote_he
}

/** The next unused id for a claim added by the reviewer. Sent to the backend, which requires unique ids. */
export function nextManualClaimId(nodes: readonly ReviewNode[]): string {
  const taken = new Set(nodes.map((node) => node.id))
  let n = 1
  while (taken.has(`u${n}`)) n += 1
  return `u${n}`
}

/** A local key for a relation added by the reviewer. Never sent: the backend assigns edge ids. */
export function nextManualRelationKey(edges: readonly ReviewEdge[]): string {
  const taken = new Set(edges.map((edge) => edge.id))
  let n = 1
  while (taken.has(`manual-edge-${n}`)) n += 1
  return `manual-edge-${n}`
}
