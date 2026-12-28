import type { AnalysisSession } from '../types/analysisSession'
import type { EdgeType, QuoteStatus, Side } from '../types/qbaf'
import type {
  EvaluateBlocker,
  EvaluatedResult,
  ReviewCounts,
  ReviewEdge,
  ReviewIssue,
  ReviewItems,
  ReviewNode,
  ReviewPageState,
  ReviewSession,
  ReviewStatus,
  StatusCounts,
} from '../types/review'
import { findOriginalNode, isQuoteEdited } from './reviewChanges'

const emptyCounts = (): StatusCounts => ({ total: 0, pending: 0, approved: 0, rejected: 0 })

/**
 * Whether a relation leaves the graph together with a rejected claim. The backend removes the
 * relations of every claim in `removed_ids`; the frontend shows this rather than changing the
 * relation's own review status.
 */
export function isDetached(edge: ReviewEdge, rejectedClaims: ReadonlySet<string>): boolean {
  return rejectedClaims.has(edge.source) || rejectedClaims.has(edge.target)
}

export const rejectedClaimIds = (items: ReviewItems): Set<string> =>
  new Set(items.claim.filter((node) => node.reviewStatus === 'rejected').map((node) => node.id))

/**
 * Counts derived from the records. A relation detached by a rejected claim is decided (it cannot be
 * part of the graph) and is counted as rejected.
 */
export function getReviewCounts(items: ReviewItems): ReviewCounts {
  const counts: ReviewCounts = { ...emptyCounts(), byType: { claim: emptyCounts(), relation: emptyCounts() }, detachedRelations: 0 }
  const rejected = rejectedClaimIds(items)
  const add = (bucket: StatusCounts, status: ReviewStatus) => {
    bucket.total += 1
    bucket[status] += 1
  }
  for (const node of items.claim) {
    add(counts, node.reviewStatus)
    add(counts.byType.claim, node.reviewStatus)
  }
  for (const edge of items.relation) {
    const detached = edge.reviewStatus !== 'rejected' && isDetached(edge, rejected)
    if (detached) counts.detachedRelations += 1
    const status = detached ? 'rejected' : edge.reviewStatus
    add(counts, status)
    add(counts.byType.relation, status)
  }
  return counts
}

/** Share of items decided, or null when there is nothing to review. */
export function getReviewProgress(counts: StatusCounts): number | null {
  return counts.total === 0 ? null : (counts.approved + counts.rejected) / counts.total
}

// ---------- evidence view ----------

/** `edited`: the quote was changed in this draft and the backend has not checked it yet. */
export type EvidenceStatus = QuoteStatus | 'edited'

export interface EvidenceView {
  status: EvidenceStatus
  /** Code-point offsets from the backend, for the quote as checked. */
  start?: number
  end?: number
  /** Whether the status comes from the analysis response or from the latest current evaluation. */
  checkedBy: 'analysis' | 'evaluation' | null
}

/** Whether the latest evaluation was computed from the draft exactly as it is now. */
export function isEvaluationCurrent(session: ReviewSession): session is ReviewSession & { evaluated: EvaluatedResult } {
  return session.evaluated !== null && session.evaluated.draftRevision === session.changes.length
}

/**
 * The quote check that applies to a claim's quote as it is now: the backend's own result, never a
 * frontend guess. After an edit, the status is `edited` until a current evaluation checks it again.
 */
export function getEvidenceView(session: ReviewSession, node: ReviewNode): EvidenceView {
  if (isEvaluationCurrent(session)) {
    const evaluated = session.evaluated.response.qbaf.nodes.find((candidate) => candidate.id === node.id)
    if (evaluated && evaluated.evidence.quote_he === node.quote_he) {
      const { quote_status: status, start, end } = evaluated.evidence
      return { status, start, end, checkedBy: 'evaluation' }
    }
  }
  if (isQuoteEdited(session, node)) return { status: 'edited', checkedBy: null }
  const original = findOriginalNode(session, node)
  if (!original) return { status: 'missing', checkedBy: null }
  const { quote_status: status, start, end } = original.evidence
  return { status, start, end, checkedBy: 'analysis' }
}

// ---------- filters ----------

export interface ItemFilters {
  query: string
  status: ReviewStatus | 'all'
  side: Side | 'all'
  relationType: EdgeType | 'all'
  quoteStatus: EvidenceStatus | 'all'
}

export const EMPTY_FILTERS: ItemFilters = { query: '', status: 'all', side: 'all', relationType: 'all', quoteStatus: 'all' }

const normalize = (text: string) => text.trim().toLocaleLowerCase('he')

function matches(query: string, ...fields: (string | undefined)[]): boolean {
  const needle = normalize(query)
  return !needle || fields.some((field) => field !== undefined && normalize(field).includes(needle))
}

export function filterClaims(nodes: ReviewNode[], filters: ItemFilters): ReviewNode[] {
  return nodes.filter(
    (node) =>
      (filters.status === 'all' || node.reviewStatus === filters.status) &&
      (filters.side === 'all' || node.side === filters.side) &&
      matches(filters.query, node.claim_he, node.id, node.quote_he),
  )
}

export function filterEvidence(session: ReviewSession, filters: ItemFilters): ReviewNode[] {
  return session.items.claim.filter(
    (node) =>
      (filters.quoteStatus === 'all' || getEvidenceView(session, node).status === filters.quoteStatus) &&
      (filters.side === 'all' || node.side === filters.side) &&
      matches(filters.query, node.quote_he, node.claim_he, node.id),
  )
}

/** Relations are searched by the text of the claims they connect. */
export function filterRelations(edges: ReviewEdge[], filters: ItemFilters, claimText: ReadonlyMap<string, string>): ReviewEdge[] {
  return edges.filter(
    (edge) =>
      (filters.status === 'all' || edge.reviewStatus === filters.status) &&
      (filters.relationType === 'all' || edge.type === filters.relationType) &&
      matches(filters.query, edge.source, edge.target, claimText.get(edge.source), claimText.get(edge.target)),
  )
}

/** Relations that involve a claim: shown when it is rejected or removed, never changed silently. */
export function getClaimRelations(items: ReviewItems, claimId: string): ReviewEdge[] {
  return items.relation.filter((edge) => edge.source === claimId || edge.target === claimId)
}

// ---------- page and actions ----------

export function getReviewPageState(input: {
  analysis: AnalysisSession | null
  hasLocalDocument: boolean
  review: ReviewSession | null
}): ReviewPageState {
  const { analysis, hasLocalDocument, review } = input
  if (!analysis) return hasLocalDocument ? { kind: 'not-started' } : { kind: 'no-analysis' }
  switch (analysis.state.status) {
    case 'submitting':
      return { kind: 'analyzing' }
    case 'failed':
      return { kind: 'analysis-failed', failure: analysis.state.failure }
    case 'cancelled':
      return { kind: 'analysis-cancelled' }
    case 'succeeded':
      // A review of any other run is never shown.
      return review && review.analysisSessionId === analysis.id ? { kind: 'ready', session: review } : { kind: 'no-analysis' }
  }
}

/** What prevents sending the review to /api/evaluate. Pending items are a review matter, not a graph error. */
export function getEvaluateBlockers(input: { counts: ReviewCounts; issues: ReviewIssue[]; session: ReviewSession }): EvaluateBlocker[] {
  const blockers: EvaluateBlocker[] = []
  if (input.session.evaluation.status === 'submitting') blockers.push('evaluating')
  if (input.counts.pending > 0) blockers.push('pending-items')
  if (input.issues.some((issue) => issue.severity === 'error')) blockers.push('validation-errors')
  return blockers
}
