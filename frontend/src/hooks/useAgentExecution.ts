import { useEffect, useMemo } from 'react'
import {
  EXECUTION_UPDATES_AVAILABLE,
  subscribeToExecution,
} from '../services/executionService'
import { useExecutionStore } from '../stores/executionStore'
import { useReviewStore } from '../stores/reviewStore'
import { getAgentStats, getOverallProgress, getReviewReadiness } from '../utils/agentExecution'

/**
 * View data for the Agent Center: the tracked analysis, its latest snapshot and values derived
 * from it. Also owns the update subscription, which is inactive until the transport exists.
 */
export function useAgentExecution() {
  const tracked = useExecutionStore((state) => state.tracked)
  const snapshot = useExecutionStore((state) => state.snapshot)
  const applySnapshot = useExecutionStore((state) => state.applySnapshot)
  const analysisId = tracked?.analysisId ?? null
  // Results are available once an extraction for this analysis has been received (services/resultsService.ts).
  const reviewAnalysisId = useReviewStore((state) => state.session?.analysisId ?? null)

  useEffect(() => {
    if (!analysisId || !EXECUTION_UPDATES_AVAILABLE) return
    // The store discards snapshots of any other analysis, so late updates after a switch are harmless.
    return subscribeToExecution(analysisId, {
      onSnapshot: (next) => void applySnapshot(next),
      // Error presentation is part of the pending contract (docs/agent-execution-integration.md).
      onError: () => undefined,
    })
  }, [analysisId, applySnapshot])

  const derived = useMemo(
    () =>
      snapshot
        ? { stats: getAgentStats(snapshot.agents), progress: getOverallProgress(snapshot) }
        : null,
    [snapshot],
  )

  const review = getReviewReadiness(snapshot, snapshot !== null && reviewAnalysisId === snapshot.analysisId)

  return { tracked, snapshot, stats: derived?.stats ?? null, progress: derived?.progress ?? null, review }
}
