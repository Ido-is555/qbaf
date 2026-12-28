/** Why "start analysis" is currently unavailable. */
export type StartBlocker =
  | 'no-document'
  | 'validating'
  | 'invalid-document'
  | 'dataset-unavailable'
  /** PDF and JSON can be previewed, but the live analysis accepts text only. */
  | 'format-not-supported'
  /** Shorter than the backend accepts (main.analyze_text). */
  | 'text-too-short'
  | 'api-not-configured'
  /** An analysis request is already in flight. */
  | 'analysis-running'

export type StartReadiness = { canStart: true } | { canStart: false; blocker: StartBlocker }
