import type { StartReadiness } from '../types/analysis'
import type { DocumentSource, SelectedDocument } from '../types/document'

interface ReadinessInput {
  source: DocumentSource
  document: SelectedDocument | null
  backendAvailable: boolean
}

/** Decides whether an analysis can start, and if not, the first reason why. */
export function getStartReadiness({ source, document, backendAvailable }: ReadinessInput): StartReadiness {
  if (source === 'dataset') return { canStart: false, blocker: 'dataset-unavailable' }
  if (!document) return { canStart: false, blocker: 'no-document' }
  if (document.status === 'validating') return { canStart: false, blocker: 'validating' }
  if (document.status === 'invalid') return { canStart: false, blocker: 'invalid-document' }
  if (!backendAvailable) return { canStart: false, blocker: 'backend-unavailable' }
  return { canStart: true }
}
