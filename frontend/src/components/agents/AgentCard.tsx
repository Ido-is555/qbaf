import { ChevronDown } from 'lucide-react'
import { useId, useState } from 'react'
import type { AgentExecution } from '../../types/execution'
import { getAgentDuration, getAgentProgress, hasAgentDetails } from '../../utils/agentExecution'
import { cn } from '../../utils/cn'
import { formatDuration } from '../../utils/formatTime'
import { ProgressBar } from '../common/ProgressBar'
import { AgentDetails } from './AgentDetails'
import { AgentStatusBadge } from './AgentStatusBadge'

interface AgentCardProps {
  agent: AgentExecution
  agentNames: ReadonlyMap<string, string>
  now: number
}

const percentFormat = new Intl.NumberFormat('he-IL', { style: 'percent', maximumFractionDigits: 0 })

export function AgentCard({ agent, agentNames, now }: AgentCardProps) {
  const [expanded, setExpanded] = useState(false)
  const detailsId = useId()
  const titleId = useId()
  const progress = getAgentProgress(agent)
  const showDetailsToggle = hasAgentDetails(agent)

  const duration = getAgentDuration(agent, now)

  return (
    <article
      aria-labelledby={titleId}
      className={cn(
        'flex flex-col rounded-lg border bg-surface p-3',
        agent.status === 'running' ? 'border-accent/40' : 'border-border',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 id={titleId} className="min-w-0 text-sm leading-5 font-semibold text-text break-words">
          {agent.name}
        </h3>
        <AgentStatusBadge status={agent.status} />
      </div>

      {agent.role && <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted">{agent.role}</p>}

      {progress !== null && (
        <div className="mt-2.5 flex items-center gap-2">
          <ProgressBar value={progress} label={`התקדמות ${agent.name}`} size="sm" />
          <span className="w-9 shrink-0 text-end text-xs text-muted" dir="ltr">
            {percentFormat.format(progress)}
          </span>
        </div>
      )}

      {agent.error && !expanded && (
        <p className="mt-2 line-clamp-2 rounded-md bg-danger/5 px-2 py-1.5 text-xs leading-5 text-danger">
          {agent.error.message}
        </p>
      )}

      {(duration !== null || showDetailsToggle) && (
        <div className="flex items-center justify-between gap-2 pt-2.5">
          <span className="text-xs text-muted">
            {duration !== null && `${agent.status === 'running' ? 'פועל' : 'משך'}: ${formatDuration(duration)}`}
          </span>
          {showDetailsToggle && (
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls={detailsId}
              onClick={() => setExpanded((value) => !value)}
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium text-accent hover:bg-accent/5 focus-visible:outline-2 focus-visible:outline-accent"
            >
              {expanded ? 'הסתרת פרטים' : 'פרטים'}
              <ChevronDown
                className={cn('size-3.5 transition-transform', expanded && 'rotate-180')}
                aria-hidden="true"
              />
            </button>
          )}
        </div>
      )}

      {expanded && <AgentDetails id={detailsId} agent={agent} agentNames={agentNames} now={now} />}
    </article>
  )
}
