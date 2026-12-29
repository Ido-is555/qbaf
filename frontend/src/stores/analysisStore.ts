import { create } from 'zustand'
import type {
  DocumentFormat,
  DocumentProcessingResult,
  DocumentSource,
  SelectedDocument,
} from '../types/document'

interface AnalysisDraftState {
  source: DocumentSource
  /** The current document, including its validation status, preview content and error. */
  document: SelectedDocument | null

  /** Switching the source drops the chosen document: it belongs to the other source. */
  setSource: (source: DocumentSource) => void
  /** Registers a newly chosen file (replacing any current one) and returns its selection id. */
  beginDocument: (file: File, format: DocumentFormat | null) => string
  /** Applies a validation result, unless the document was replaced or removed in the meantime. */
  resolveDocument: (id: string, result: DocumentProcessingResult) => void
  clearDocument: () => void
  resetDraft: () => void
}

let selectionCounter = 0

const INITIAL_STATE = { source: 'upload', document: null } satisfies Pick<
  AnalysisDraftState,
  'source' | 'document'
>

/**
 * The in-progress analysis draft. Deliberately not persisted: File objects and document content
 * stay in memory only, and are gone after a page reload.
 */
export const useAnalysisStore = create<AnalysisDraftState>()((set) => ({
  ...INITIAL_STATE,

  setSource: (source) => set((state) => (state.source === source ? state : { source, document: null })),

  beginDocument: (file, format) => {
    selectionCounter += 1
    const id = `document-${selectionCounter}`
    set({ document: { id, file, format, status: 'validating', content: null, error: null } })
    return id
  },

  resolveDocument: (id, result) =>
    set((state) => {
      if (state.document?.id !== id) return state
      return {
        document: result.ok
          ? { ...state.document, status: 'valid', content: result.content, error: null }
          : { ...state.document, status: 'invalid', content: null, error: result.error },
      }
    }),

  clearDocument: () => set({ document: null }),

  resetDraft: () => set(INITIAL_STATE),
}))
