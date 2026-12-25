import { useMemo } from 'react'
import { useAnalysisSessionStore } from '../stores/analysisSessionStore'
import { useAnalysisStore } from '../stores/analysisStore'
import { useReviewStore } from '../stores/reviewStore'
import { getGraphPageState, type GraphPageState } from '../utils/evaluatedSelectors'
import { getReviewPageState } from '../utils/reviewSelectors'

/**
 * Which graph the page may show: only the /api/evaluate result of the current run's review draft
 * exactly as it is now. Otherwise, which workflow step is missing.
 */
export function useGraphPage(): GraphPageState {
  const analysis = useAnalysisSessionStore((state) => state.session)
  const review = useReviewStore((state) => state.session)
  const hasLocalDocument = useAnalysisStore((state) => state.source === 'upload' && state.document !== null)

  return useMemo(
    () => getGraphPageState(getReviewPageState({ analysis, hasLocalDocument, review })),
    [analysis, hasLocalDocument, review],
  )
}
