import { ENTITY_TYPES } from '../constants/reviewConfig'
import type { Party, RelationType } from '../types/argumentation'
import type { AnalysisRunStatus } from '../types/execution'
import type {
  GraphBlocker,
  ReviewCounts,
  ReviewedClaim,
  ReviewedEvidence,
  ReviewedRelation,
  ReviewIssue,
  ReviewItems,
  ReviewPageState,
  ReviewSession,
  ReviewStatus,
  StatusCounts,
} from '../types/review'

/** Counts derived from the review records themselves; nothing is hardcoded or estimated. */
export function getReviewCounts(items: ReviewItems): ReviewCounts {
  const empty = (): StatusCounts => ({ total: 0, pending: 0, approved: 0, rejected: 0 })
  const counts: ReviewCounts = { ...empty(), byType: { claim: empty(), evidence: empty(), relation: empty() } }
  for (const entityType of ENTITY_TYPES) {
    for (const item of items[entityType]) {
      for (const bucket of [counts, counts.byType[entityType]]) {
        bucket.total += 1
        bucket[item.reviewStatus] += 1
      }
    }
  }
  return counts
}

/** Share of items reviewed (approved or rejected), or null when there is nothing to review. */
export function getReviewProgress(counts: StatusCounts): number | null {
  return counts.total === 0 ? null : (counts.approved + counts.rejected) / counts.total
}

export interface ItemFilters {
  query: string
  status: ReviewStatus | 'all'
  party: Party | 'all'
  relationType: RelationType | 'all'
}

export const EMPTY_FILTERS: ItemFilters = { query: '', status: 'all', party: 'all', relationType: 'all' }

const normalize = (text: string) => text.trim().toLocaleLowerCase('he')

function matches(query: string, ...fields: (string | undefined)[]): boolean {
  const needle = normalize(query)
  return !needle || fields.some((field) => field !== undefined && normalize(field).includes(needle))
}

export function filterClaims(claims: ReviewedClaim[], filters: ItemFilters): ReviewedClaim[] {
  return claims.filter(
    (claim) =>
      (filters.status === 'all' || claim.reviewStatus === filters.status) &&
      (filters.party === 'all' || claim.party === filters.party) &&
      matches(filters.query, claim.text, claim.id, claim.source?.quote),
  )
}

export function filterEvidence(evidence: ReviewedEvidence[], filters: ItemFilters): ReviewedEvidence[] {
  return evidence.filter(
    (item) =>
      (filters.status === 'all' || item.reviewStatus === filters.status) &&
      (filters.party === 'all' || item.party === filters.party) &&
      matches(filters.query, item.description, item.id, item.source?.quote),
  )
}

/** Relations are searched by the text of the claims they connect. */
export function filterRelations(
  relations: ReviewedRelation[],
  filters: ItemFilters,
  claimText: ReadonlyMap<string, string>,
): ReviewedRelation[] {
  return relations.filter(
    (relation) =>
      (filters.status === 'all' || relation.reviewStatus === filters.status) &&
      (filters.relationType === 'all' || relation.type === filters.relationType) &&
      matches(filters.query, relation.id, claimText.get(relation.sourceClaimId), claimText.get(relation.targetClaimId)),
  )
}

export interface ClaimDependents {
  evidence: ReviewedEvidence[]
  relations: ReviewedRelation[]
}

/** Evidence and relations that refer to a claim. Shown whenever a claim is rejected or removed. */
export function getClaimDependents(items: ReviewItems, claimId: string): ClaimDependents {
  return {
    evidence: items.evidence.filter((evidence) => evidence.claimIds.includes(claimId)),
    relations: items.relation.filter(
      (relation) => relation.sourceClaimId === claimId || relation.targetClaimId === claimId,
    ),
  }
}

/** Which page state applies, given the tracked analysis, its status and any review session. */
export function getReviewPageState(input: {
  trackedAnalysisId: string | null
  runStatus: AnalysisRunStatus | null
  hasLocalDocument: boolean
  session: ReviewSession | null
}): ReviewPageState {
  const { trackedAnalysisId, runStatus, hasLocalDocument, session } = input
  if (!trackedAnalysisId) return hasLocalDocument ? { kind: 'not-started' } : { kind: 'no-analysis' }
  // Results of any other analysis are never shown.
  if (session && session.analysisId === trackedAnalysisId) return { kind: 'ready', session }
  if (runStatus === 'failed') return { kind: 'failed' }
  if (runStatus === 'completed') return { kind: 'results-unavailable' }
  return { kind: 'in-progress', status: runStatus ?? 'waiting' }
}

/**
 * What still prevents continuing to the graph. The review conditions come from the records; the
 * last condition, a server-side save that confirms graph readiness, cannot be met until the
 * persistence contract exists.
 */
export function getGraphBlockers(input: {
  counts: ReviewCounts
  issues: ReviewIssue[]
  graphReadinessConfirmed: boolean
}): GraphBlocker[] {
  const blockers: GraphBlocker[] = []
  if (input.counts.pending > 0) blockers.push('pending-items')
  if (input.issues.some((issue) => issue.severity === 'error' && issue.code !== 'pending-items')) {
    blockers.push('validation-errors')
  }
  if (input.counts.byType.claim.approved === 0) blockers.push('no-approved-claims')
  if (!input.graphReadinessConfirmed) blockers.push('not-saved-on-server')
  return blockers
}
