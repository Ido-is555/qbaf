import type { LucideIcon } from 'lucide-react'
import { AGENT_STATUS_DISPLAY } from '../../constants/agentConfig'
import { STATUS_TONE_TEXT, type StatusTone } from '../../constants/statusTones'
import type { AgentStats as AgentStatsData } from '../../types/execution'
import { cn } from '../../utils/cn'

interface AgentStatsProps {
  /** Null when agent definitions have not been reported: shown as unknown, never as zero. */
  stats: AgentStatsData | null
}

interface Tile {
  label: string
  icon: LucideIcon
  tone: StatusTone
  value: (stats: AgentStatsData) => number
  /** Shown only when this returns true; tiles without it are always shown. */
  shownWhen?: (stats: AgentStatsData) => boolean
}

/**
 * One tile per status, so every agent is counted exactly once. Pending (waiting its turn) and
 * blocked (cannot proceed) are separate, with distinct icons and colours. Unrecognised statuses get
 * their own tile when present, rather than being folded into another count.
 */
const TILES: Tile[] = [
  { label: 'הושלמו', ...pick('completed'), value: (s) => s.completed },
  { label: 'בביצוע', ...pick('running'), value: (s) => s.running },
  { label: 'ממתינים', ...pick('pending'), value: (s) => s.pending },
  { label: 'חסומים', ...pick('blocked'), value: (s) => s.blocked },
  { label: 'נכשלו', ...pick('failed'), value: (s) => s.failed },
  { label: 'לא מוכר', ...pick('unknown'), value: (s) => s.unknown, shownWhen: (s) => s.unknown > 0 },
]

function pick(status: Exclude<keyof AgentStatsData, 'total'>) {
  const { icon, tone } = AGENT_STATUS_DISPLAY[status]
  return { icon, tone }
}

const numberFormat = new Intl.NumberFormat('he-IL')

export function AgentStats({ stats }: AgentStatsProps) {
  // Unknown definitions: the always-shown tiles, each with a dash.
  const tiles = TILES.filter(({ shownWhen }) => !shownWhen || (stats !== null && shownWhen(stats)))

  return (
    <section aria-labelledby="agent-stats-title" className="@container">
      <h2 id="agent-stats-title" className="sr-only">
        סיכום מצב הסוכנים
      </h2>
      {/* One row whenever the content area allows, however many tiles are shown. */}
      <ul className="grid grid-cols-2 gap-3 @min-[30rem]:grid-cols-3 @min-[44rem]:grid-flow-col @min-[44rem]:grid-cols-none @min-[44rem]:auto-cols-fr">
        {tiles.map(({ label, icon: Icon, tone, value }) => (
          <li
            key={label}
            className="flex items-center gap-3 rounded-xl border border-border/70 bg-surface px-4 py-3 shadow-card"
          >
            <Icon className={cn('size-5 shrink-0', STATUS_TONE_TEXT[tone])} aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-xs text-muted">{label}</p>
              <p className="text-lg leading-6 font-semibold text-text">
                {stats ? (
                  numberFormat.format(value(stats))
                ) : (
                  <span aria-label="לא ידוע">—</span>
                )}
              </p>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-muted">{stats ? describe(stats) : 'רשימת הסוכנים טרם התקבלה מהשרת.'}</p>
    </section>
  )
}

/** Completed count out of the known total; every status has its own tile. */
function describe(stats: AgentStatsData): string {
  return `${numberFormat.format(stats.completed)} מתוך ${numberFormat.format(stats.total)} סוכנים הושלמו.`
}
