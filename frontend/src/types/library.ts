/*
 * The local database as the backend lists it: GET /api/cases and GET /api/analyses
 * (poc/backend/cases_api.py). The catalog never carries ruling texts.
 */

export interface CaseRecord {
  id: string
  case_number: string
  review_status: 'pending' | 'hold' | 'approved'
  full_chars: number
  candidate_chars: number
  /** Number of saved analyses. */
  analyses: number
  /** Decided by the server with the same rule that guards /api/analyze. */
  can_analyze: boolean
  /** Why the ruling cannot be analysed, in Hebrew. Empty when it can. */
  reason: string
}

export interface SavedAnalysis {
  id: string
  case_number: string | null
  filename: string
  created_at: string
  reviewed_at: string | null
  leaning_he: string | null
  root_strength: number | null
  claims: number
  relations: number
}
