import { AgentActivityLog } from '../components/agents/AgentActivityLog'
import { AgentCenterEmptyState } from '../components/agents/AgentCenterEmptyState'
import { AnalysisOverview } from '../components/agents/AnalysisOverview'
import { AnalysisResultCard } from '../components/agents/AnalysisResultCard'
import { useNow } from '../hooks/useNow'
import { useAnalysisSessionStore } from '../stores/analysisSessionStore'
import { useAnalysisStore } from '../stores/analysisStore'
import { useReviewStore } from '../stores/reviewStore'

export function AgentCenterPage() {
  // Locally selected document: read from the analysis draft, never copied.
  const source = useAnalysisStore((state) => state.source)
  const draftDocument = useAnalysisStore((state) => state.document)
  const localDocument = source === 'upload' ? draftDocument : null

  const session = useAnalysisSessionStore((state) => state.session)
  const reviewSessionId = useReviewStore((state) => state.session?.analysisSessionId ?? null)
  const now = useNow(session?.state.status === 'submitting')

  if (!session) {
    return localDocument ? <AnalysisOverview mode="local" document={localDocument} /> : <AgentCenterEmptyState />
  }

  // Review is offered only for a valid response of this very run.
  const reviewReady = session.state.status === 'succeeded' && session.result !== null && reviewSessionId === session.id

  return (
    <div className="space-y-4">
      <AnalysisOverview mode="session" session={session} reviewReady={reviewReady} now={now} />
      {/* Container-based: side by side whenever the content area allows, not tied to the viewport. */}
      <div className="@container">
        <div className="grid items-start gap-4 @min-[44rem]:grid-cols-[minmax(0,1fr)_minmax(17rem,30%)]">
          <AnalysisResultCard session={session} />
          <AgentActivityLog events={session.events} now={now} />
        </div>
      </div>
    </div>
  )
}
