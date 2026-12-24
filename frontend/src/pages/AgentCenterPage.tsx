import { useMemo } from 'react'
import { AgentActivityLog } from '../components/agents/AgentActivityLog'
import { AgentCenterEmptyState } from '../components/agents/AgentCenterEmptyState'
import { AgentPipeline } from '../components/agents/AgentPipeline'
import { AgentStats } from '../components/agents/AgentStats'
import { AnalysisOverview } from '../components/agents/AnalysisOverview'
import { useAgentExecution } from '../hooks/useAgentExecution'
import { useNow } from '../hooks/useNow'
import { useAnalysisStore } from '../stores/analysisStore'

export function AgentCenterPage() {
  // Locally selected document: read from the analysis draft, never copied.
  const source = useAnalysisStore((state) => state.source)
  const draftDocument = useAnalysisStore((state) => state.document)
  const localDocument = source === 'upload' ? draftDocument : null

  const { tracked, snapshot, stats, progress, review } = useAgentExecution()
  const isActive = snapshot?.status === 'queued' || snapshot?.status === 'running'
  const now = useNow(isActive)

  const agentNames = useMemo(
    () => new Map((snapshot?.agents ?? []).map((agent) => [agent.id, agent.name])),
    [snapshot?.agents],
  )

  if (!tracked) {
    return localDocument ? (
      <AnalysisOverview mode="local" document={localDocument} />
    ) : (
      <AgentCenterEmptyState />
    )
  }

  return (
    <div className="space-y-4">
      <AnalysisOverview
        mode="submitted"
        documentName={tracked.submittedDocumentName}
        snapshot={snapshot}
        progress={progress}
        review={review}
        now={now}
      />
      <AgentStats stats={stats} />
      {/* Container-based: side by side whenever the content area allows, not tied to the viewport. */}
      <div className="@container">
        <div className="grid items-start gap-4 @min-[44rem]:grid-cols-[minmax(0,1fr)_minmax(17rem,30%)]">
          <AgentPipeline agents={snapshot?.agents ?? null} agentNames={agentNames} now={now} />
          <AgentActivityLog events={snapshot?.events ?? []} agentNames={agentNames} now={now} />
        </div>
      </div>
    </div>
  )
}
