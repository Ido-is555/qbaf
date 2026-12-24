import type { Claim, Evidence, ExtractionResult, Relation } from './argumentation'

/*
 * PROVISIONAL review model: the human review of an extraction result, held on the client until
 * server-side persistence exists. Not a backend contract. See docs/review-integration.md.
 */

export type ReviewStatus = 'pending' | 'approved' | 'rejected'

/** Whether an item came from the extraction or was added by the reviewer. */
export type ItemOrigin = 'extracted' | 'manual'

export type ReviewEntityType = 'claim' | 'evidence' | 'relation'

/**
 * Review metadata carried by every item. Whether an item was modified is not stored: it is derived
 * by comparing the item with the frozen original (utils/reviewChanges.ts), so undoing an edit by
 * hand also clears it.
 */
export interface ReviewMeta {
  origin: ItemOrigin
  reviewStatus: ReviewStatus
  /**
   * Position of an extracted item in the original extraction. Links it to its original record even
   * when the backend sent duplicate IDs (flagged by validation). Absent for manual items.
   */
  originalIndex?: number
}

export type ReviewedClaim = Claim & ReviewMeta
export type ReviewedEvidence = Evidence & ReviewMeta
export type ReviewedRelation = Relation & ReviewMeta

export interface ReviewItems {
  claim: ReviewedClaim[]
  evidence: ReviewedEvidence[]
  relation: ReviewedRelation[]
}

export type ReviewAction = 'create' | 'update' | 'approve' | 'reject' | 'reopen' | 'remove'

/** One user action, recorded in order. Values are copies; nothing references live state. */
export interface ReviewChange {
  /** Sequence number within the session. */
  seq: number
  entityType: ReviewEntityType
  entityId: string
  action: ReviewAction
  /** Changed fields before and after (update), or the status before and after (status changes). */
  before?: Record<string, unknown>
  after?: Record<string, unknown>
  /** When the user made the change (client clock). */
  at: string
}

/** The review of one analysis. Scoped to the backend-issued analysis ID. */
export interface ReviewSession {
  analysisId: string
  /** The extraction as received, deep-frozen. Never edited. */
  original: Readonly<ExtractionResult>
  items: ReviewItems
  changes: ReviewChange[]
  /** A newer extraction that arrived while the draft had changes; applied only on request. */
  incoming: Readonly<ExtractionResult> | null
  /**
   * Set only when a server-side submission of this exact draft confirms that graph construction can
   * proceed; any later change clears it. Nothing sets it until persistence exists.
   */
  graphReadinessConfirmed: boolean
}

export type IssueSeverity = 'error' | 'warning'

export type ReviewIssueCode =
  | 'claim-text-required'
  | 'evidence-description-required'
  | 'invalid-party'
  | 'duplicate-id'
  | 'evidence-claim-missing'
  | 'evidence-claim-rejected'
  | 'evidence-without-claims'
  | 'relation-type-invalid'
  | 'relation-endpoint-missing'
  | 'relation-endpoint-rejected'
  | 'relation-duplicate'
  | 'relation-conflict'
  | 'relation-self'
  | 'relation-cycle'
  | 'pending-items'

/** A validation finding. Errors block continuing to the graph; warnings need a reviewer's eye. */
export interface ReviewIssue {
  code: ReviewIssueCode
  severity: IssueSeverity
  entityType: ReviewEntityType
  /** The item to show when the user asks to locate the issue. */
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
}

/** Why continuing to the graph is unavailable. */
export type GraphBlocker =
  | 'pending-items'
  | 'validation-errors'
  | 'no-approved-claims'
  | 'not-saved-on-server'

/** What the Review page can show for the current analysis. */
export type ReviewPageState =
  | { kind: 'no-analysis' }
  | { kind: 'not-started' }
  | { kind: 'in-progress'; status: 'waiting' | 'queued' | 'running' | 'unknown' }
  | { kind: 'failed' }
  | { kind: 'results-unavailable' }
  | { kind: 'ready'; session: ReviewSession }

/**
 * What the frontend would hand over when saving or submitting a review: the client-side content
 * only, not an agreed request schema.
 */
export interface ReviewSubmission {
  analysisId: string
  /** Revision of the extraction the review is based on, for conflict detection. */
  baseRevision?: number
  items: ReviewItems
  changes: ReviewChange[]
}
