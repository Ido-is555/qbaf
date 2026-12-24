import { useEffect, useMemo } from 'react'
import { useAnalysisSessionStore } from '../stores/analysisSessionStore'
import { useAnalysisStore } from '../stores/analysisStore'
import { useReviewStore } from '../stores/reviewStore'
import type { ReviewSession } from '../types/review'
import { getEvaluateBlockers, getReviewCounts, getReviewPageState } from '../utils/reviewSelectors'
import { validateReview } from '../utils/reviewValidation'

/** Everything the Review page needs: which state applies, the review of the current run, and derived values. */
export function useReview() {
  const analysis = useAnalysisSessionStore((state) => state.session)
  const review = useReviewStore((state) => state.session)
  const source = useAnalysisStore((state) => state.source)
  const draftDocument = useAnalysisStore((state) => state.document)

  const pageState = getReviewPageState({ analysis, hasLocalDocument: source === 'upload' && draftDocument !== null, review })
  const session = pageState.kind === 'ready' ? pageState.session : null

  useUnsavedChangesWarning((session?.changes.length ?? 0) > 0)

  const derived = useMemo(() => (session ? deriveReview(session) : null), [session])
  return { pageState, session, derived }
}

function deriveReview(session: ReviewSession) {
  const counts = getReviewCounts(session.items)
  const issues = validateReview(session)
  const evaluateBlockers = getEvaluateBlockers({ counts, issues, session })
  const claimText = new Map(session.items.claim.map((node) => [node.id, node.claim_he]))
  return { counts, issues, evaluateBlockers, claimText }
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
