import { Bot, BotOff } from 'lucide-react'
import type { AgentExecution } from '../../types/execution'
import { Card } from '../common/Card'
import { EmptyState } from '../common/EmptyState'
import { AgentCard } from './AgentCard'

interface AgentPipelineProps {
  /** Null when agent definitions have not been reported; [] when reported as none. */
  agents: AgentExecution[] | null
  agentNames: ReadonlyMap<string, string>
  now: number
}

const numberFormat = new Intl.NumberFormat('he-IL')

/**
 * Renders any number of agents, in the order the backend supplied them. Order and dependencies are
 * never inferred; agents running in parallel simply show as running at the same time.
 */
export function AgentPipeline({ agents, agentNames, now }: AgentPipelineProps) {
  return (
    <Card as="section" aria-labelledby="agent-pipeline-title" className="@container p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="agent-pipeline-title" className="text-base font-semibold text-text">
          סוכני הניתוח
        </h2>
        {agents && agents.length > 0 && (
          <span className="text-xs text-muted">{numberFormat.format(agents.length)} סוכנים</span>
        )}
      </div>

      {agents === null ? (
        <EmptyState
          icon={Bot}
          title="רשימת הסוכנים טרם התקבלה"
          description="פרטי הסוכנים יוצגו כאן כשהשרת ידווח עליהם."
        />
      ) : agents.length === 0 ? (
        <EmptyState icon={BotOff} title="לא דווחו סוכנים" description="השרת לא דיווח על סוכנים בניתוח זה." />
      ) : (
        <>
          <p className="mt-0.5 mb-3 text-xs text-muted">
            הסוכנים מוצגים בסדר שבו דווחו. סדר זה אינו מעיד בהכרח על סדר הביצוע.
          </p>
          {/* items-start: expanding one card's details must not stretch its row neighbours. */}
          <ul className="grid items-start gap-3 @min-[34rem]:grid-cols-2 @min-[54rem]:grid-cols-3">
            {agents.map((agent) => (
              <li key={agent.id}>
                <AgentCard agent={agent} agentNames={agentNames} now={now} />
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  )
}
