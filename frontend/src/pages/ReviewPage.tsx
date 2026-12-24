import { ReviewEmptyState } from '../components/review/ReviewEmptyState'
import { ReviewOverview } from '../components/review/ReviewOverview'
import { ReviewWorkspace } from '../components/review/ReviewWorkspace'
import { useReview } from '../hooks/useReview'

export function ReviewPage() {
  const { pageState, localDocument, derived } = useReview()

  if (pageState.kind !== 'ready') return <ReviewEmptyState state={pageState} />
  if (!derived) return null
  const { session } = pageState

  return (
    <div className="space-y-4">
      <ReviewOverview session={session} counts={derived.counts} />
      {/* Keyed by analysis, so tab, filter and editor state never carry over to another analysis. */}
      <ReviewWorkspace
        key={session.analysisId}
        session={session}
        localDocument={localDocument}
        counts={derived.counts}
        issues={derived.issues}
        graphBlockers={derived.graphBlockers}
      />
    </div>
  )
}
