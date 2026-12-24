/*
 * PROVISIONAL argumentation domain model, shared by the Review, Graph and Evidence pages.
 *
 * These are frontend models, not backend DTOs: no extraction schema has been agreed. A future
 * adapter in services/resultsService.ts maps the real payload onto them.
 * See docs/review-integration.md.
 */

/**
 * Who advances a claim or relies on evidence. `unknown` is a real value, not an error: uncertain
 * attribution is never forced into plaintiff or defendant.
 */
export type Party = 'plaintiff' | 'defendant' | 'third-party' | 'shared' | 'unknown'

export type RelationType = 'support' | 'attack'

/** Identifies the exact document an analysis was run on. */
export interface SourceDocumentIdentity {
  /** Backend identifier of the submitted document. */
  id: string
  /** File name as submitted, for display only: never proof of identity. */
  name: string
  /** SHA-256 of the submitted bytes (hex), when supplied. The only basis for matching a local file. */
  sha256?: string
}

/** Where a claim or evidence item comes from in the source document. Every field is optional. */
export interface SourceReference {
  /** Exact text as it appears in the document. Never reconstructed when missing. */
  quote?: string
  page?: number
  /** Paragraph number or label as used in the judgment, e.g. 12 or "12(ב)". */
  paragraph?: string
  /** Character offsets into the document text: start inclusive, end exclusive. */
  charStart?: number
  charEnd?: number
}

export interface Claim {
  id: string
  text: string
  party: Party
  source?: SourceReference
  /**
   * Initial weight supplied by the backend, if any. Distinct from QBAF strength, which is computed
   * by the backend's semantics and never by the frontend. Never invented or defaulted.
   */
  baseScore?: number
}

export interface Evidence {
  id: string
  description: string
  source?: SourceReference
  /** Claims this evidence is associated with. */
  claimIds: string[]
  party: Party
}

/** A directed relation: the source claim supports or attacks the target claim. */
export interface Relation {
  id: string
  sourceClaimId: string
  targetClaimId: string
  type: RelationType
}

/** What the extraction stage produced for one analysis. */
export interface ExtractionResult {
  /** Backend-issued analysis identifier; results for any other analysis are discarded. */
  analysisId: string
  /** Optional, monotonically increasing version; older versions are discarded. */
  revision?: number
  document: SourceDocumentIdentity
  claims: Claim[]
  evidence: Evidence[]
  relations: Relation[]
}
