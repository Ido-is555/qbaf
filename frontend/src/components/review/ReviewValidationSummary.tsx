import { CircleAlert, CircleCheck, Server, TriangleAlert } from 'lucide-react'
import { TAB_DISPLAY } from '../../constants/reviewConfig'
import type { QbafIssue } from '../../types/qbaf'
import type { ReviewIssue, ReviewSession } from '../../types/review'
import { cn } from '../../utils/cn'
import { isEvaluationCurrent } from '../../utils/reviewSelectors'
import { Button } from '../common/Button'
import { ItemId } from './ReviewBadges'

interface ReviewValidationSummaryProps {
  session: ReviewSession
  issues: ReviewIssue[]
  onLocate: (issue: Pick<ReviewIssue, 'tab' | 'entityId'>) => void
}

const numberFormat = new Intl.NumberFormat('he-IL')

/**
 * The frontend's checks of the draft (errors first: they block the recalculation), then the
 * backend's own report (`qbaf.issues`) for the latest response, which is information only.
 */
export function ReviewValidationSummary({ session, issues, onLocate }: ReviewValidationSummaryProps) {
  const errors = issues.filter((issue) => issue.severity === 'error')
  const warnings = issues.filter((issue) => issue.severity === 'warning')
  const ordered = [...errors, ...warnings]
  const relationById = new Map(session.items.relation.map((edge) => [edge.id, edge]))
  const itemLabel = (issue: ReviewIssue) => {
    const edge = issue.tab === 'relation' ? relationById.get(issue.entityId) : undefined
    return edge ? `${edge.source}→${edge.target}` : issue.entityId
  }

  const fromEvaluation = isEvaluationCurrent(session)
  const serverIssues = (fromEvaluation ? session.evaluated.response : session.original).qbaf.issues
  const claimIds = new Set(session.items.claim.map((node) => node.id))

  return (
    <section aria-labelledby="validation-title" className="min-w-0 space-y-4">
      <div>
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 id="validation-title" className="text-base font-semibold text-text">
            בדיקות תקינות
          </h2>
          <span className="text-xs text-muted" aria-live="polite">
            {numberFormat.format(errors.length)} שגיאות · {numberFormat.format(warnings.length)} אזהרות
          </span>
        </div>
        <p className="mt-0.5 text-xs text-muted">שגיאות חוסמות את החישוב מחדש; אזהרות דורשות תשומת לב בלבד.</p>

        {ordered.length === 0 ? (
          <p className="mt-2 flex items-center gap-1.5 text-sm text-success">
            <CircleCheck className="size-4" aria-hidden="true" />
            לא נמצאו בעיות במבנה הגרף.
          </p>
        ) : (
          <ul className="mt-2 max-h-56 space-y-1 overflow-y-auto pe-1" tabIndex={0} aria-label="רשימת הבעיות">
            {ordered.map((issue, index) => {
              const isError = issue.severity === 'error'
              const Icon = isError ? CircleAlert : TriangleAlert
              return (
                <li key={`${issue.code}-${issue.entityId}-${index}`} className="flex items-start gap-2 rounded-md px-1 py-1 hover:bg-surface-muted/60">
                  <Icon className={cn('mt-0.5 size-4 shrink-0', isError ? 'text-danger' : 'text-warning')} aria-hidden="true" />
                  <span className="sr-only">{isError ? 'שגיאה: ' : 'אזהרה: '}</span>
                  <p className="min-w-0 flex-1 text-sm leading-5 text-text">
                    <span className="text-muted">
                      {TAB_DISPLAY[issue.tab].singular} <ItemId id={itemLabel(issue)} />:{' '}
                    </span>
                    <span dir="auto">{issue.message}</span>
                  </p>
                  <Button size="sm" variant="ghost" onClick={() => onLocate(issue)} aria-label={`מעבר אל ${TAB_DISPLAY[issue.tab].singular} ${itemLabel(issue)}`}>
                    מעבר
                  </Button>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {serverIssues.length > 0 && (
        <div>
          <h3 className="flex items-center gap-1.5 text-sm font-semibold text-text">
            <Server className="size-4 text-muted" aria-hidden="true" />
            הערות השרת {fromEvaluation ? 'על החישוב מחדש' : 'על החילוץ'}
          </h3>
          <p className="mt-0.5 text-xs text-muted">כפי שהשרת דיווח. השרת מחשב את הגרף גם כשהוא מסמן שגיאה.</p>
          <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto pe-1" tabIndex={0} aria-label="הערות השרת">
            {serverIssues.map((issue, index) => (
              <ServerIssue key={`${issue.code}-${index}`} issue={issue} locatable={issue.node_ids.find((id) => claimIds.has(id))} onLocate={onLocate} />
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

function ServerIssue({ issue, locatable, onLocate }: { issue: QbafIssue; locatable?: string; onLocate: ReviewValidationSummaryProps['onLocate'] }) {
  const isError = issue.severity === 'error'
  return (
    <li className="flex items-start gap-2 rounded-md px-1 py-1">
      <span className={cn('mt-0.5 shrink-0 rounded px-1 text-[0.6875rem] font-semibold', isError ? 'bg-danger/10 text-danger' : 'bg-warning/10 text-warning')}>
        {isError ? 'שגיאה' : 'אזהרה'}
      </span>
      <p dir="auto" className="min-w-0 flex-1 text-sm leading-5 text-text">
        {issue.message_he || issue.code}
      </p>
      {locatable && (
        <Button size="sm" variant="ghost" onClick={() => onLocate({ tab: 'claim', entityId: locatable })} aria-label={`מעבר אל טענה ${locatable}`}>
          מעבר
        </Button>
      )}
    </li>
  )
}
