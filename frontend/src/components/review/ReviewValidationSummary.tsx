import { CircleAlert, CircleCheck, TriangleAlert } from 'lucide-react'
import { ENTITY_DISPLAY } from '../../constants/reviewConfig'
import type { ReviewIssue } from '../../types/review'
import { cn } from '../../utils/cn'
import { Button } from '../common/Button'
import { ItemId } from './ReviewBadges'

interface ReviewValidationSummaryProps {
  issues: ReviewIssue[]
  onLocate: (issue: ReviewIssue) => void
}

const numberFormat = new Intl.NumberFormat('he-IL')

/** Errors first, then warnings; each one can take the user to the item concerned. */
export function ReviewValidationSummary({ issues, onLocate }: ReviewValidationSummaryProps) {
  const errors = issues.filter((issue) => issue.severity === 'error')
  const warnings = issues.filter((issue) => issue.severity === 'warning')
  const ordered = [...errors, ...warnings]

  return (
    <section aria-labelledby="validation-title" className="min-w-0">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 id="validation-title" className="text-base font-semibold text-text">
          בדיקות תקינות
        </h2>
        <span className="text-xs text-muted" aria-live="polite">
          {numberFormat.format(errors.length)} שגיאות · {numberFormat.format(warnings.length)} אזהרות
        </span>
      </div>

      {ordered.length === 0 ? (
        <p className="mt-2 flex items-center gap-1.5 text-sm text-success">
          <CircleCheck className="size-4" aria-hidden="true" />
          לא נמצאו בעיות.
        </p>
      ) : (
        <ul className="mt-2 max-h-56 space-y-1 overflow-y-auto pe-1" tabIndex={0} aria-label="רשימת הבעיות">
          {ordered.map((issue, index) => {
            const Icon = issue.severity === 'error' ? CircleAlert : TriangleAlert
            return (
              <li key={`${issue.code}-${issue.entityType}-${issue.entityId}-${index}`} className="flex items-start gap-2 rounded-md px-1 py-1 hover:bg-surface-muted/60">
                <Icon className={cn('mt-0.5 size-4 shrink-0', issue.severity === 'error' ? 'text-danger' : 'text-warning')} aria-hidden="true" />
                <span className="sr-only">{issue.severity === 'error' ? 'שגיאה: ' : 'אזהרה: '}</span>
                <p className="min-w-0 flex-1 text-sm leading-5 text-text">
                  {issue.code !== 'pending-items' && (
                    <span className="text-muted">
                      {ENTITY_DISPLAY[issue.entityType].singular} <ItemId id={issue.entityId} />:{' '}
                    </span>
                  )}
                  <span dir="auto">{issue.message}</span>
                </p>
                <Button size="sm" variant="ghost" onClick={() => onLocate(issue)} aria-label={`מעבר אל ${ENTITY_DISPLAY[issue.entityType].singular} ${issue.entityId}`}>
                  מעבר
                </Button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
