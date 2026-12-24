import type { ReactNode } from 'react'
import type { AgentExecution } from '../../types/execution'
import { getAgentDuration } from '../../utils/agentExecution'
import { formatDuration, formatTimestamp } from '../../utils/formatTime'

interface AgentDetailsProps {
  id: string
  agent: AgentExecution
  agentNames: ReadonlyMap<string, string>
  now: number
}

/**
 * Supplied execution details only. Everything is rendered as plain text; the data is expected to be
 * user-safe (no prompts, model reasoning, stack traces or raw logs), as the adapter guarantees.
 */
export function AgentDetails({ id, agent, agentNames, now }: AgentDetailsProps) {
  const started = formatTimestamp(agent.startedAt, now)
  const completed = formatTimestamp(agent.completedAt, now)
  const duration = getAgentDuration(agent, now)

  return (
    <dl id={id} className="mt-2.5 space-y-1.5 border-t border-border pt-2.5 text-xs">
      {agent.role && <Row label="תפקיד">{agent.role}</Row>}
      {agent.dependsOn && agent.dependsOn.length > 0 && (
        <Row label="תלוי בסוכנים">
          <ul className="flex flex-wrap gap-1">
            {agent.dependsOn.map((dependencyId) => (
              <li key={dependencyId} className="rounded-md bg-surface-muted px-1.5 py-0.5">
                {agentNames.get(dependencyId) ?? dependencyId}
              </li>
            ))}
          </ul>
        </Row>
      )}
      {started && (
        <Row label="התחלה">
          <time dateTime={agent.startedAt}>{started}</time>
        </Row>
      )}
      {completed && (
        <Row label="סיום">
          <time dateTime={agent.completedAt}>{completed}</time>
        </Row>
      )}
      {duration !== null && <Row label="משך">{formatDuration(duration)}</Row>}
      {agent.outputSummary && (
        <Row label="סיכום פלט">
          <p className="whitespace-pre-wrap">{agent.outputSummary}</p>
        </Row>
      )}
      {agent.error && (
        <Row label="שגיאה">
          <p className="text-danger">{agent.error.message}</p>
        </Row>
      )}
    </dl>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-2">
      <dt className="leading-5 text-muted">{label}</dt>
      <dd className="leading-5 break-words text-text">{children}</dd>
    </div>
  )
}
