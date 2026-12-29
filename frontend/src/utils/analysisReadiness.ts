import { ANALYZE_MIN_TEXT_LENGTH } from '../constants/apiConfig'
import type { StartReadiness } from '../types/analysis'
import type { SelectedDocument } from '../types/document'

interface ReadinessInput {
  document: SelectedDocument | null
  apiConfigured: boolean
  analysisRunning: boolean
}

/** Decides whether an analysis can start, and if not, the first reason why. */
export function getStartReadiness({ document, apiConfigured, analysisRunning }: ReadinessInput): StartReadiness {
  if (analysisRunning) return { canStart: false, blocker: 'analysis-running' }
  if (!document) return { canStart: false, blocker: 'no-document' }
  if (document.status === 'validating') return { canStart: false, blocker: 'validating' }
  if (document.status === 'invalid' || !document.content) return { canStart: false, blocker: 'invalid-document' }
  // Only text goes to /api/analyze; PDF and JSON are never converted to text behind the user's back.
  if (document.content.format !== 'txt') return { canStart: false, blocker: 'format-not-supported' }
  if (document.content.text.trim().length < ANALYZE_MIN_TEXT_LENGTH) return { canStart: false, blocker: 'text-too-short' }
  if (!apiConfigured) return { canStart: false, blocker: 'api-not-configured' }
  return { canStart: true }
}
