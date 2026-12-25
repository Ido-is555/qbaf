import { ArrowRight, ClipboardList, FileSearch, FileText, Repeat2, TriangleAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CYCLE_NOTE, NON_CONVERGED, SCORE_DECIMALS } from '../../constants/graphConfig'
import { ROUTES } from '../../constants/routes'
import type { EvaluatedGraph } from '../../utils/evaluatedSelectors'
import { cn } from '../../utils/cn'
import { formatTimestamp } from '../../utils/formatTime'
import { Card } from '../common/Card'
import { TruncatedText } from '../common/TruncatedText'
import { formatScore } from './formatScore'

const NEXT_STEPS = [
  { label: 'אימות ראיות', icon: FileSearch },
  { label: 'סיכום ניתוח', icon: ClipboardList },
] as const

/**
 * One compact line: the evaluated result the graph shows, its notes, and the workflow around it
 * (back to the review; the next steps, not implemented yet). A calculation that did not converge
 * gets a prominent warning, and its root strength and leaning are marked as unreliable.
 */
export function GraphSummaryBar({ evaluated }: { evaluated: EvaluatedGraph }) {
  const { summary, qbaf, filename, receivedAt } = evaluated
  const converged = qbaf.converged
  const computedAt = formatTimestamp(receivedAt)

  return (
    <Card as="section" aria-labelledby="graph-summary-title" className="@container shrink-0 overflow-hidden">
      <h2 id="graph-summary-title" className="sr-only">
        תוצאת החישוב
      </h2>
      <div className="grid grid-cols-1 items-center gap-x-4 gap-y-1 px-4 py-2 @min-[48rem]:grid-cols-[minmax(0,1fr)_auto]">
        <div className="flex min-w-0 max-w-[26rem] items-center gap-1.5 text-sm">
          <FileText className="size-4 shrink-0 text-muted" aria-hidden="true" />
          <TruncatedText text={filename} className="font-medium text-text" />
          {computedAt && <span className="shrink-0 text-xs text-muted">· חושב ב־{computedAt}</span>}
        </div>

        <dl className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm @min-[48rem]:col-span-2 @min-[48rem]:row-start-2">
          <div className="flex items-baseline gap-1.5">
            <dt className="text-xs text-muted">עוצמת הטענה המרכזית</dt>
            <dd className={cn('flex items-baseline gap-1 font-semibold', converged ? 'text-text' : 'text-warning')}>
              <bdi dir="ltr" className="tabular-nums" title={String(summary.root_strength)}>
                {formatScore(summary.root_strength, SCORE_DECIMALS.details)}
              </bdi>
              {!converged && <span className="text-xs font-medium">({NON_CONVERGED.scoreLabel})</span>}
            </dd>
          </div>
          <div className="flex items-baseline gap-1.5">
            <dt className="text-xs text-muted">נטיית המודל</dt>
            <dd className={cn('font-semibold', converged ? 'text-text' : 'text-warning')}>
              {summary.leaning_he}
              {!converged && <span className="ms-1 text-xs font-medium">({NON_CONVERGED.leaningLabel})</span>}
            </dd>
          </div>
          {!qbaf.is_dag && (
            <div className="flex items-center gap-1 text-xs text-muted">
              <dt className="sr-only">מבנה</dt>
              <dd className="flex items-center gap-1">
                <Repeat2 className="size-3.5" aria-hidden="true" />
                {converged ? CYCLE_NOTE.converged : CYCLE_NOTE.notConverged}
              </dd>
            </div>
          )}
          {qbaf.issues.length > 0 && (
            <div className="flex items-center gap-1 text-xs font-medium text-warning">
              <dt className="sr-only">הערות</dt>
              <dd className="flex items-center gap-1">
                <TriangleAlert className="size-3.5" aria-hidden="true" />
                {qbaf.issues.length} הערות שרת
              </dd>
            </div>
          )}
        </dl>

        <nav aria-label="שלבי העבודה" className="flex flex-wrap items-center gap-1.5 @min-[48rem]:col-start-2 @min-[48rem]:row-start-1 @min-[48rem]:justify-end">
          <Link
            to={ROUTES.review}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-text transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <ArrowRight className="size-3.5" aria-hidden="true" />
            חזרה לסקירה
          </Link>
          {NEXT_STEPS.map(({ label, icon: Icon }) => (
            <span
              key={label}
              role="link"
              aria-disabled="true"
              title="השלב הבא בתהליך; טרם מומש"
              className="inline-flex h-8 cursor-not-allowed items-center gap-1 rounded-lg border border-dashed border-border px-2 text-xs text-muted"
            >
              <Icon className="size-3.5" aria-hidden="true" />
              {label}
              <span className="rounded bg-surface-muted px-1 text-[0.625rem]">בפיתוח</span>
            </span>
          ))}
        </nav>
      </div>

      {!converged && (
        <div role="alert" className="flex items-start gap-2 border-t border-danger/25 bg-danger/5 px-4 py-2 text-sm">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden="true" />
          <p className="text-text">
            <span className="font-semibold text-danger">{NON_CONVERGED.title}. </span>
            {NON_CONVERGED.text}
          </p>
        </div>
      )}
    </Card>
  )
}
