import type { RequestFailure } from '../services/apiClient'
import type { AnalysisResponse } from './qbaf'

/*
 * One run of POST /api/analyze, as seen by this browser tab. The endpoint is synchronous and reports
 * no progress, stages or agents, so the only states are: waiting for the answer, answered, failed
 * or cancelled. Times are taken from this computer's clock when the client sent or received.
 */

export type AnalysisRequestState =
  | { status: 'submitting' }
  | { status: 'succeeded'; receivedAt: string }
  | { status: 'failed'; failure: RequestFailure; failedAt: string }
  | { status: 'cancelled'; cancelledAt: string }

export type SessionEventType = 'request-sent' | 'response-received' | 'request-failed' | 'request-cancelled' | 'opened-from-database'

/** Something the client itself did or observed. Never a server-side progress event. */
export interface SessionEvent {
  id: string
  type: SessionEventType
  /** ISO 8601, client clock. */
  at: string
  attempt: number
  message?: string
}

export interface AnalysisSession {
  /**
   * Generated in this tab to tell analysis runs apart. NOT a backend identifier: the backend issues
   * none (its `document_id` is the file name).
   */
  id: string
  filename: string
  /** The exact text sent as `text`. Quote offsets in the response refer to this string. */
  sourceText: string
  /** 1 for the first request, increased by each retry. */
  attempt: number
  /** When the current attempt was sent. */
  sentAt: string
  state: AnalysisRequestState
  /** The validated response, deep-frozen. Set only on success. */
  result: Readonly<AnalysisResponse> | null
  events: SessionEvent[]
}
