import { useMemo } from 'react'
import { useAnalysisSessionStore } from '../stores/analysisSessionStore'
import { useReviewStore } from '../stores/reviewStore'
import { getEvaluatedAnalysis, getGraphModel } from '../utils/evaluatedSelectors'

/**
 * The evaluated analysis of the current run, for the graph, evidence and summary pages. Null until
 * /api/evaluate has answered for the review draft exactly as it is now.
 */
export function useEvaluatedAnalysis() {
  const analysisId = useAnalysisSessionStore((state) => state.session?.id ?? null)
  const review = useReviewStore((state) => state.session)

  return useMemo(() => {
    const evaluated = review && review.analysisSessionId === analysisId ? getEvaluatedAnalysis(review) : null
    return evaluated ? { ...evaluated, graph: getGraphModel(evaluated.qbaf) } : null
  }, [analysisId, review])
}
