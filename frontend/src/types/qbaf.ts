/*
 * The analysis backend's API contract: POST /api/analyze and POST /api/evaluate.
 *
 * Source: poc/backend/CONTRACT.md, examples/sample_response.json and the implementation in
 * main.py and qbaf_analysis.py (branch feature/qbaf-engine). Field names are the backend's own
 * (snake_case) and are not renamed, so payloads can be sent back unchanged apart from the
 * reviewer's corrections. Responses are validated before use (utils/qbafParse.ts).
 *
 * Objects may carry fields beyond those listed here: the backend passes the extractor's output
 * through (`{**raw, ...}`). They are kept and sent back, never displayed unless listed here.
 */

/** Sides recognised by the backend (qbaf_analysis._side). Anything else is shown as `unknown`. */
export type Side = 'plaintiff' | 'defendant' | 'court' | 'unknown'

export type EdgeType = 'support' | 'attack'

/** Result of the backend's quote check (qbaf_analysis.locate_quotes). */
export type QuoteStatus = 'found' | 'not_found' | 'missing' | 'not_checked'

export type UnclearReason = 'quote_not_found' | 'quote_missing' | 'balanced'

export type Leaning = 'plaintiff' | 'defendant' | 'undecided'

export type WeightsMode = 'uniform' | 'levels' | 'given'

export type IssueSeverity = 'error' | 'warning'

export interface QbafEvidence {
  quote_he: string
  quote_status: QuoteStatus
  /**
   * Position of the quote in the source text: start inclusive, end exclusive, counted in Unicode
   * code points (Python string indices), not UTF-16 code units. Present only when `found`.
   */
  start?: number
  end?: number
  [key: string]: unknown
}

export interface QbafNode {
  id: string
  side: Side
  speaker_he?: string
  claim_he: string
  /** `weak` | `medium` | `strong` when the extractor supplied it. Only used by the `levels` weights. */
  strength_level?: string
  evidence: QbafEvidence
  /** Base score used in this computation, 0..1. Set by the backend's weights mode. */
  base_score: number
  /** DF-QuAD strength computed by the backend, 0..1. Never computed in the frontend. */
  final_score: number
  is_root: boolean
  unclear_reasons: string[]
  [key: string]: unknown
}

export interface QbafEdge {
  /** `${source}->${target}`, assigned by the backend. */
  id: string
  /** The claim that supports or attacks. */
  source: string
  /** The claim affected. */
  target: string
  type: EdgeType
  [key: string]: unknown
}

export interface QbafIssue {
  code: string
  severity: IssueSeverity
  message_he: string
  node_ids: string[]
  edge?: { source?: unknown; target?: unknown; type?: unknown }
  [key: string]: unknown
}

export interface Qbaf {
  document_id?: string
  case_numbers?: string[]
  scope_he?: string
  root_id: string
  nodes: QbafNode[]
  edges: QbafEdge[]
  semantics: string
  weights: string
  default_base_score: number
  is_dag: boolean
  converged: boolean
  issues: QbafIssue[]
  [key: string]: unknown
}

export interface InfluenceEntry {
  node_id: string
  /** Positive: the claim strengthens the root claim; negative: it weakens it. */
  effect: number
  direction: 'strengthens' | 'weakens' | 'none'
  root_strength_without: number
  flips_leaning: boolean
}

export interface UnclearEntry {
  node_id: string
  reasons: string[]
}

export interface WeightsComparisonEntry {
  root_strength: number
  leaning: Leaning
}

export interface AnalysisSummary {
  root_id: string
  /** Strength of the root claim. An argumentation strength, NOT a probability of winning. */
  root_strength: number
  leaning: Leaning
  leaning_he: string
  counts: {
    claims: number
    plaintiff: number
    defendant: number
    court: number
    unknown: number
    support: number
    attack: number
  }
  top_influential: InfluenceEntry[]
  top_is_tied: boolean
  influence: InfluenceEntry[]
  unclear: UnclearEntry[]
  issues: QbafIssue[]
  weights: {
    mode: string
    /** Null when the extraction carried no `strength_level`. */
    comparison: {
      uniform: WeightsComparisonEntry
      levels: WeightsComparisonEntry
      leaning_changed: boolean
    } | null
  }
  is_dag: boolean
  converged: boolean
}

/** Response of both /api/analyze and /api/evaluate. */
export interface AnalysisResponse {
  qbaf: Qbaf
  summary: AnalysisSummary
  /** Id in the local database. Absent when the analysis was not saved. */
  analysis_id?: string
}

export interface AnalyzeRequest {
  filename: string
  /** The document text exactly as it is shown and highlighted in the frontend. */
  text: string
}

/**
 * Body of /api/evaluate. `weights` is deliberately omitted: the backend's default (`uniform`) is
 * used, and no custom weighting is offered.
 */
export interface EvaluateRequest {
  /** The received qbaf with the reviewer's corrections. */
  qbaf: Record<string, unknown>
  source_text: string
  /** Rejected claims. The backend removes their relations itself. Never the root claim. */
  removed_ids: string[]
  /** The saved analysis whose graph this review replaces. */
  analysis_id?: string
}
