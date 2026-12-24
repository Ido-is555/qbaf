import type { DocumentFormat } from './document'

/**
 * What the frontend has to hand over when an analysis starts.
 * This is the client-side input only, not an agreed backend request schema.
 */
export interface AnalysisSubmission {
  file: File
  format: DocumentFormat
}

/** Why "start analysis" is currently unavailable. */
export type StartBlocker =
  | 'no-document'
  | 'validating'
  | 'invalid-document'
  | 'dataset-unavailable'
  | 'backend-unavailable'

export type StartReadiness = { canStart: true } | { canStart: false; blocker: StartBlocker }
