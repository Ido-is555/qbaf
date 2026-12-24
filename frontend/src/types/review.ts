import type { RequestFailure } from '../services/apiClient'
import type { AnalysisResponse, EdgeType, Side } from './qbaf'

/*
 * The human review of one analysis response, held in memory only. Review metadata (status, origin)
 * is frontend-only and is never sent to the backend: utils/evaluateRequest.ts builds the
 * /api/evaluate payload from the received qbaf plus the reviewer's corrections.
 */

export type ReviewStatus = 'pending' | 'approved' | 'rejected'

/** Whether an item came from the analysis response or was added by the reviewer. */
export type ItemOrigin = 'extracted' | 'manual'

/** Records that carry a review status: claims (qbaf.nodes) and relations (qbaf.edges). */
export type ReviewEntityType = 'claim' | 'relation'

/**
 * The review tabs. Evidence is not an entity of its own in the API: each claim carries one nested
 * evidence object, so the evidence tab is a view of the claims, and editing a quote edits its claim.
 */
export type ReviewTab = 'claim' | 'evidence' | 'relation'

export interface ReviewMeta {
  origin: ItemOrigin
  reviewStatus: ReviewStatus
  /** Position in the original qbaf.nodes / qbaf.edges. Absent for manual items. */
  originalIndex?: number
}

/** The editable part of a claim. Everything else is kept from the received node. */
export interface ReviewNode extends ReviewMeta {
  /** Stable: never changed by the review. Manual claims get a new id unique in the graph. */
  id: string
  claim_he: string
  side: Side
  /** evidence.quote_he. */
  quote_he: string
}

export interface ReviewEdge extends ReviewMeta {
  /**
   * Local key of the relation. For extracted relations it is the backend's edge id
   * (`source->target`); manual relations get a local key that is never sent.
   */
  id: string
  source: string
  target: string
  type: EdgeType
}

export interface ReviewItems {
  claim: ReviewNode[]
  relation: ReviewEdge[]
}

export type ReviewAction = 'create' | 'update' | 'approve' | 'reject' | 'reopen' | 'remove'

/** One reviewer action, in order. Values are copies. */
export interface ReviewChange {
  seq: number
  entityType: ReviewEntityType
  entityId: string
  action: ReviewAction
  before?: Record<string, unknown>
  after?: Record<string, unknown>
  /** Client clock. */
  at: string
}

/** A successful /api/evaluate response and the draft it was computed from. */
export interface EvaluatedResult {
  response: Readonly<AnalysisResponse>
  /** `changes.length` of the draft that was sent. The result is current only while it still matches. */
  draftRevision: number
  receivedAt: string
}

export type EvaluationRequestState =
  | { status: 'idle' }
  | { status: 'submitting'; requestId: string; draftRevision: number; sentAt: string }
  | { status: 'failed'; failure: RequestFailure; draftRevision: number; failedAt: string }

export interface ReviewSession {
  /** The local analysis run this review belongs to (types/analysisSession.ts). */
  analysisSessionId: string
  filename: string
  /** The exact text that was analysed: the basis of every quote offset. */
  sourceText: string
  /** The /api/analyze response as received, deep-frozen. Never edited. */
  original: Readonly<AnalysisResponse>
  /** qbaf.root_id of the original response. The root claim is never replaced or removed. */
  rootId: string
  items: ReviewItems
  changes: ReviewChange[]
  evaluation: EvaluationRequestState
  /** The latest successful evaluation. Kept after later failures, but only current while unchanged. */
  evaluated: EvaluatedResult | null
}

export type IssueSeverity = 'error' | 'warning'

export type ReviewIssueCode =
  | 'root-missing'
  | 'root-rejected'
  | 'claim-text-required'
  | 'duplicate-claim-id'
  | 'relation-type-invalid'
  | 'relation-endpoint-missing'
  | 'relation-self'
  | 'relation-duplicate'
  | 'relation-conflict'
  | 'relation-from-root'
  | 'relation-endpoint-rejected'
  | 'relation-cycle'
  | 'claim-disconnected'
  | 'claim-court'
  | 'claim-side-unknown'
  | 'relation-same-side-attack'
  | 'relation-cross-side-support'
  | 'quote-missing'
  | 'quote-not-found'
  | 'quote-edited'

/**
 * A finding of the frontend's validation. Errors block "אישור וחישוב מחדש"; warnings do not.
 * Pending review items are not issues: they are tracked separately (utils/reviewSelectors.ts).
 */
export interface ReviewIssue {
  code: ReviewIssueCode
  severity: IssueSeverity
  /** Where to show the item. */
  tab: ReviewTab
  entityId: string
  message: string
}

export interface StatusCounts {
  total: number
  pending: number
  approved: number
  rejected: number
}

export interface ReviewCounts extends StatusCounts {
  byType: Record<ReviewEntityType, StatusCounts>
  /** Relations that will be removed together with a rejected claim; counted as decided. */
  detachedRelations: number
}

/** Why "אישור וחישוב מחדש" is unavailable. */
export type EvaluateBlocker = 'pending-items' | 'validation-errors' | 'evaluating'

/** What the Review page can show. */
export type ReviewPageState =
  | { kind: 'no-analysis' }
  | { kind: 'not-started' }
  | { kind: 'analyzing' }
  | { kind: 'analysis-failed'; failure: RequestFailure }
  | { kind: 'analysis-cancelled' }
  | { kind: 'ready'; session: ReviewSession }
