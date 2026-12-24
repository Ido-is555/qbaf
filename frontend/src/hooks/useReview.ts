import { useEffect, useMemo } from 'react'
import { fetchExtractionResults, RESULTS_BACKEND_AVAILABLE } from '../services/resultsService'
import { useAnalysisStore } from '../stores/analysisStore'
import { useExecutionStore } from '../stores/executionStore'
import { useReviewStore } from '../stores/reviewStore'
import type { ReviewSession } from '../types/review'
import { getGraphBlockers, getReviewCounts, getReviewPageState } from '../utils/reviewSelectors'
import { validateReview } from '../utils/reviewValidation'

/**
 * Everything the Review page needs: which state applies, the session of the tracked analysis, and
 * values derived from its records. Also owns loading results, which stays inactive until the
 * results contract exists.
 */
export function useReview() {
  const tracked = useExecutionStore((state) => state.tracked)
  const runStatus = useExecutionStore((state) => state.snapshot?.status ?? null)
  const source = useAnalysisStore((state) => state.source)
  const draftDocument = useAnalysisStore((state) => state.document)
  const session = useReviewStore((state) => state.session)

  const localDocument = source === 'upload' ? draftDocument : null
  const trackedAnalysisId = tracked?.analysisId ?? null
  const pageState = getReviewPageState({ trackedAnalysisId, runStatus, hasLocalDocument: localDocument !== null, session })
  const activeSession = pageState.kind === 'ready' ? pageState.session : null

  useEffect(() => {
    if (!trackedAnalysisId || runStatus !== 'completed' || !RESULTS_BACKEND_AVAILABLE) return
    let cancelled = false
    fetchExtractionResults(trackedAnalysisId)
      .then((result) => !cancelled && useReviewStore.getState().receiveExtraction(result))
      // Error presentation is part of the pending contract (docs/review-integration.md).
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [trackedAnalysisId, runStatus])

  const hasUnsavedChanges = (activeSession?.changes.length ?? 0) > 0
  useUnsavedChangesWarning(hasUnsavedChanges)

  const derived = useMemo(() => (activeSession ? deriveReview(activeSession) : null), [activeSession])

  return { pageState, session: activeSession, localDocument, tracked, derived }
}

function deriveReview(session: ReviewSession) {
  const counts = getReviewCounts(session.items)
  const issues = validateReview(session.items)
  // Readiness is confirmed only by a server-side submission (services/resultsService.ts).
  const graphBlockers = getGraphBlockers({ counts, issues, graphReadinessConfirmed: session.graphReadinessConfirmed })
  const claimText = new Map(session.items.claim.map((claim) => [claim.id, claim.text]))
  return { counts, issues, graphBlockers, claimText }
}

/** Asks the browser to confirm leaving the page while the draft exists only in memory. */
function useUnsavedChangesWarning(active: boolean) {
  useEffect(() => {
    if (!active) return
    const handler = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [active])
}
