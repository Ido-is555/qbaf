import { SESSION_EVENT_DISPLAY } from '../../constants/agentConfig'
import { STATUS_TONE_TEXT } from '../../constants/statusTones'
import type { SessionEvent } from '../../types/analysisSession'
import { cn } from '../../utils/cn'
import { formatTimestamp } from '../../utils/formatTime'
import { Card } from '../common/Card'

interface AgentActivityLogProps {
  /** Events recorded by this browser, in the order they happened. */
  events: SessionEvent[]
  now: number
}

const numberFormat = new Intl.NumberFormat('he-IL')

/**
 * What this browser did and observed for the current analysis: sent, answered, failed, cancelled.
 * Newest first. These are client events with this computer's clock, not server progress.
 */
export function AgentActivityLog({ events, now }: AgentActivityLogProps) {
  const ordered = [...events].reverse()

  return (
    <Card as="section" aria-labelledby="activity-log-title" className="flex min-w-0 flex-col p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="activity-log-title" className="text-base font-semibold text-text">
          יומן הבקשה
        </h2>
        {ordered.length > 1 && <span className="text-xs text-muted">החדשים ראשונים</span>}
      </div>
      <p className="mt-0.5 text-xs text-muted">אירועים שנרשמו בדפדפן זה, לפי השעון של המחשב.</p>

      {ordered.length === 0 ? (
        <p className="mt-2 text-sm text-muted">טרם נשלחה בקשה.</p>
      ) : (
        <ol
          tabIndex={0}
          aria-label="אירועי הבקשה"
          className="mt-3 max-h-[28rem] space-y-3 overflow-y-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {ordered.map((event) => {
            const { label, icon: Icon, tone } = SESSION_EVENT_DISPLAY[event.type]
            const time = formatTimestamp(event.at, now)
            return (
              <li key={event.id} className="flex gap-2.5">
                <Icon className={cn('mt-0.5 size-4 shrink-0', STATUS_TONE_TEXT[tone])} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm leading-5 text-text break-words">
                    {label}
                    {event.attempt > 1 && <span className="text-xs text-muted"> · ניסיון {numberFormat.format(event.attempt)}</span>}
                  </p>
                  {event.message && (
                    <p dir="auto" className="mt-0.5 text-xs leading-5 text-muted break-words">
                      {event.message}
                    </p>
                  )}
                </div>
                {time && (
                  <time dateTime={event.at} className="shrink-0 text-xs text-muted" dir="ltr">
                    {time}
                  </time>
                )}
              </li>
            )
          })}
        </ol>
      )}
    </Card>
  )
}
