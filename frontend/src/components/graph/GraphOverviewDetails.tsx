import { CircleCheck, MousePointerClick, TriangleAlert } from 'lucide-react'
import { ROOT_STRENGTH_NOTE } from '../../constants/reviewConfig'
import { CYCLE_NOTE, NON_CONVERGED, SCORE_DECIMALS } from '../../constants/graphConfig'
import { cn } from '../../utils/cn'
import type { EvaluatedGraph } from '../../utils/evaluatedSelectors'
import { ItemId } from '../review/ReviewBadges'
import { formatScore } from './formatScore'
import { GraphIssueList } from './GraphIssueList'
import { NonConvergedNotice } from './NonConvergedNotice'

interface GraphOverviewDetailsProps {
  evaluated: EvaluatedGraph
  /** Claims whose quote the backend found, but whose reported position does not hold exactly that quote. */
  unmarkedQuoteIds: readonly string[]
  onSelectNode: (id: string) => void
}

function StatusLine({ ok, text, failTone = 'warning' }: { ok: boolean; text: string; failTone?: 'warning' | 'danger' }) {
  return (
    <p className={cn('flex items-start gap-2 text-xs leading-5', !ok && failTone === 'danger' ? 'font-semibold text-danger' : 'text-text')}>
      {ok ? (
        <CircleCheck className="mt-0.5 size-3.5 shrink-0 text-success" aria-hidden="true" />
      ) : (
        <TriangleAlert className={cn('mt-0.5 size-3.5 shrink-0', failTone === 'danger' ? 'text-danger' : 'text-warning')} aria-hidden="true" />
      )}
      {text}
    </p>
  )
}

/** Shown while nothing is selected: the result for the root claim and notes about the whole graph. */
export function GraphOverviewDetails({ evaluated, unmarkedQuoteIds, onSelectNode }: GraphOverviewDetailsProps) {
  const { qbaf, summary, graph } = evaluated
  const root = graph.nodes.find((node) => node.id === graph.rootId)

  return (
    <div className="space-y-4">
      <p className="flex items-center gap-2 rounded-lg bg-accent/5 px-3 py-2 text-xs text-accent">
        <MousePointerClick className="size-4 shrink-0" aria-hidden="true" />
        יש לבחור טענה או קשר בגרף כדי לראות את פרטיהם.
      </p>

      {!qbaf.converged && <NonConvergedNotice />}

      <section aria-labelledby="graph-root-result-title" className="space-y-2">
        <h3 id="graph-root-result-title" className="text-xs font-semibold text-muted">
          תוצאת החישוב לטענה המרכזית
        </h3>
        <div className={cn('rounded-lg px-3 py-2.5', qbaf.converged ? 'bg-surface-muted/70' : 'bg-warning/10 ring-1 ring-warning/30')}>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs text-muted">עוצמת הטענה המרכזית</span>
            <bdi dir="ltr" className={cn('text-lg font-semibold tabular-nums', qbaf.converged ? 'text-text' : 'text-warning')} title={String(summary.root_strength)}>
              {formatScore(summary.root_strength, SCORE_DECIMALS.details)}
            </bdi>
          </div>
          {!qbaf.converged && <p className="text-end text-xs font-medium text-warning">({NON_CONVERGED.scoreLabel})</p>}
        </div>
        <p className="text-xs text-text">
          נטיית המודל: <span className={cn('font-semibold', !qbaf.converged && 'text-warning')}>{summary.leaning_he}</span>
          {!qbaf.converged && <span className="ms-1 font-medium text-warning">({NON_CONVERGED.leaningLabel})</span>}
        </p>
        <p className="text-[0.6875rem] leading-4 text-muted">{ROOT_STRENGTH_NOTE}</p>
        {root && (
          <button
            type="button"
            onClick={() => onSelectNode(root.id)}
            className="w-full rounded-lg border border-primary/25 px-3 py-2 text-start text-xs leading-5 text-text hover:bg-primary/5 focus-visible:outline-2 focus-visible:outline-accent"
          >
            <span className="font-semibold">הטענה המרכזית </span>
            <ItemId id={root.id} />: {root.claim}
          </button>
        )}
      </section>

      <section aria-labelledby="graph-structure-title" className="space-y-1.5">
        <h3 id="graph-structure-title" className="text-xs font-semibold text-muted">
          מבנה הגרף
        </h3>
        <p className="text-xs text-text">
          {graph.nodes.length} טענות · {graph.edges.filter((edge) => edge.type === 'support').length} קשרי תמיכה ·{' '}
          {graph.edges.filter((edge) => edge.type === 'attack').length} קשרי התקפה
        </p>
        <StatusLine ok={qbaf.is_dag} text={qbaf.is_dag ? 'אין מעגלים בגרף.' : qbaf.converged ? CYCLE_NOTE.converged : CYCLE_NOTE.notConverged} />
        <StatusLine ok={qbaf.converged} text={qbaf.converged ? 'חישוב העוצמות התכנס.' : NON_CONVERGED.title + '.'} failTone="danger" />
      </section>

      {qbaf.issues.length > 0 && (
        <section aria-labelledby="graph-issues-title" className="space-y-2">
          <h3 id="graph-issues-title" className="text-xs font-semibold text-muted">
            הערות השרת ({qbaf.issues.length})
          </h3>
          <GraphIssueList issues={qbaf.issues} onSelectNode={onSelectNode} label="הערות השרת על הגרף" />
        </section>
      )}

      {unmarkedQuoteIds.length > 0 && (
        <section aria-labelledby="graph-unmarked-title" className="space-y-1.5">
          <h3 id="graph-unmarked-title" className="flex items-center gap-1.5 text-xs font-semibold text-muted">
            <TriangleAlert className="size-3.5 text-warning" aria-hidden="true" />
            ציטוטים שלא סומנו במסמך
          </h3>
          <p className="text-xs leading-5 text-text">
            השרת איתר את הציטוטים של הטענות הבאות, אך הטקסט במיקום שדווח אינו זהה להם, ולכן הם אינם מסומנים:
          </p>
          <div className="flex flex-wrap gap-1">
            {unmarkedQuoteIds.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => onSelectNode(id)}
                className="rounded bg-surface-muted px-1.5 font-mono text-[0.6875rem] text-accent hover:bg-accent/10 focus-visible:outline-2 focus-visible:outline-accent"
                aria-label={`בחירת טענה ${id}`}
              >
                <bdi dir="ltr">{id}</bdi>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
