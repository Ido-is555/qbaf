import { create } from 'zustand'
import type { ExecutionSnapshot } from '../types/execution'

interface TrackedAnalysis {
  /** Identifier the backend issued when it accepted the analysis. */
  analysisId: string
  /** Name of the file that was actually submitted, recorded at submission time. */
  submittedDocumentName: string
}

interface ExecutionState {
  /** The analysis this view follows; null until the backend has accepted one. */
  tracked: TrackedAnalysis | null
  /** Latest execution snapshot of the tracked analysis. */
  snapshot: ExecutionSnapshot | null

  /** Starts following a newly accepted analysis, discarding everything about the previous one. */
  trackAnalysis: (tracked: TrackedAnalysis) => void
  /**
   * Applies a snapshot from the transport. Ignored when it belongs to another analysis, or when
   * both snapshots carry a revision and this one is not newer. Returns whether it was applied.
   */
  applySnapshot: (snapshot: ExecutionSnapshot) => boolean
  clearExecution: () => void
}

/**
 * Execution state of the analysis submitted to the backend. Separate from the analysis draft
 * (stores/analysisStore.ts), which holds the locally selected document. Not persisted.
 *
 * Nothing in the app calls trackAnalysis() yet: no analysis can be started until the backend is
 * connected (services/analysisService.ts), so this store stays empty in production.
 */
export const useExecutionStore = create<ExecutionState>()((set, get) => ({
  tracked: null,
  snapshot: null,

  trackAnalysis: (tracked) => set({ tracked, snapshot: null }),

  applySnapshot: (snapshot) => {
    const { tracked, snapshot: current } = get()
    if (!tracked || snapshot.analysisId !== tracked.analysisId) return false
    if (
      current?.revision !== undefined &&
      snapshot.revision !== undefined &&
      snapshot.revision <= current.revision
    ) {
      return false
    }
    set({ snapshot })
    return true
  },

  clearExecution: () => set({ tracked: null, snapshot: null }),
}))
