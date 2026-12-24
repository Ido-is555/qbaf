import { useMemo } from 'react'
import { ACTIVITY_EVENT_DISPLAY, ANALYSIS_STATUS_DISPLAY } from '../../constants/agentConfig'
import { STATUS_TONE_TEXT } from '../../constants/statusTones'
import type { ActivityEvent } from '../../types/execution'
import { orderActivityEvents, type EventOrder } from '../../utils/agentExecution'
import { cn } from '../../utils/cn'
import { formatTimestamp } from '../../utils/formatTime'
import { Card } from '../common/Card'

interface AgentActivityLogProps {
  /** Events as supplied by the backend; none are generated on the client and they are not mutated. */
  events: ActivityEvent[]
  agentNames: ReadonlyMap<string, string>
  now: number
}

const ORDER_CAPTION: Record<EventOrder, string> = {
  'newest-first': 'החדשים ראשונים',
  'as-received': 'לפי סדר הקבלה',
}

export function AgentActivityLog({ events, agentNames, now }: AgentActivityLogProps) {
  const { events: ordered, order } = useMemo(() => orderActivityEvents(events), [events])

  return (
    <Card as="section" aria-labelledby="activity-log-title" className="flex min-w-0 flex-col p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="activity-log-title" className="text-base font-semibold text-text">
          יומן פעילות
        </h2>
        {ordered.length > 1 && (
          <span className="text-xs text-muted">
            {ORDER_CAPTION[order]}
          </span>
        )}
      </div>

      {ordered.length === 0 ? (
        <p className="mt-2 text-sm text-muted">טרם התקבלו אירועים מהשרת.</p>
      ) : (
        <ol
          tabIndex={0}
          aria-label="אירועי הניתוח"
          className="mt-3 max-h-[28rem] space-y-3 overflow-y-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {ordered.map((event) => (
            <ActivityItem key={event.id} event={event} agentNames={agentNames} now={now} />
          ))}
        </ol>
      )}
    </Card>
  )
}

function ActivityItem({
  event,
  agentNames,
  now,
}: {
  event: ActivityEvent
  agentNames: ReadonlyMap<string, string>
  now: number
}) {
  const { label, icon: Icon, tone } = ACTIVITY_EVENT_DISPLAY[event.type]
  const time = formatTimestamp(event.at, now)
  const subject =
    event.type === 'analysis-status-changed'
      ? event.status && `${label}: ${ANALYSIS_STATUS_DISPLAY[event.status].label}`
      : event.agentId && `${agentNames.get(event.agentId) ?? event.agentId}: ${label}`

  return (
    <li className="flex gap-2.5">
      <Icon className={cn('mt-0.5 size-4 shrink-0', STATUS_TONE_TEXT[tone])} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-sm leading-5 text-text break-words">{subject || label}</p>
        {event.message && <p className="mt-0.5 text-xs leading-5 text-muted break-words">{event.message}</p>}
      </div>
      {time && (
        <time dateTime={event.at} className="shrink-0 text-xs text-muted" dir="ltr">
          {time}
        </time>
      )}
    </li>
  )
}
