import { ArrowLeft, CloudOff, HardDrive, Save } from 'lucide-react'
import { GRAPH_BLOCKER_MESSAGES, LOCAL_DRAFT_NOTICE } from '../../constants/reviewConfig'
import { ROUTES } from '../../constants/routes'
import type { GraphBlocker, ReviewIssue, ReviewSession } from '../../types/review'
import { Button, ButtonLink } from '../common/Button'
import { Card } from '../common/Card'
import { ReviewValidationSummary } from './ReviewValidationSummary'

interface ReviewActionsProps {
  session: ReviewSession
  issues: ReviewIssue[]
  graphBlockers: GraphBlocker[]
  onLocateIssue: (issue: ReviewIssue) => void
}

const numberFormat = new Intl.NumberFormat('he-IL')
const BLOCKERS_ID = 'graph-blockers'
const SAVE_NOTE_ID = 'server-save-note'

/**
 * Below the workspace: validation, the draft's real status (local only, never "saved") and the
 * continue-to-graph action, which needs both a clean review and the server's confirmation.
 */
export function ReviewActions({ session, issues, graphBlockers, onLocateIssue }: ReviewActionsProps) {
  const changeCount = session.changes.length
  const canContinue = graphBlockers.length === 0

  return (
    <Card className="@container p-4">
      <div className="grid gap-5 @min-[52rem]:grid-cols-[minmax(0,1fr)_minmax(16rem,22rem)]">
        <ReviewValidationSummary issues={issues} onLocate={onLocateIssue} />

        <div className="space-y-3 @min-[52rem]:border-s @min-[52rem]:border-border @min-[52rem]:ps-5">
          <section aria-labelledby="draft-status-title">
            <h2 id="draft-status-title" className="flex items-center gap-1.5 text-sm font-semibold text-text">
              <HardDrive className="size-4 text-muted" aria-hidden="true" />
              טיוטה מקומית
            </h2>
            <p className="mt-1 text-sm text-text" aria-live="polite">
              {changeCount === 0 ? 'אין שינויים ביחס לתוצאות החילוץ.' : `${numberFormat.format(changeCount)} פעולות סקירה נרשמו בטיוטה.`}
            </p>
            <p className="mt-1 flex items-start gap-1.5 text-xs leading-5 text-muted">
              <CloudOff className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              {LOCAL_DRAFT_NOTICE}
            </p>
          </section>

          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon={Save} disabled aria-describedby={SAVE_NOTE_ID}>
              שמירה בשרת
            </Button>
            {canContinue ? (
              <ButtonLink to={ROUTES.graph} icon={ArrowLeft}>
                המשך למפת הטיעונים
              </ButtonLink>
            ) : (
              <Button disabled aria-describedby={BLOCKERS_ID}>
                המשך למפת הטיעונים
              </Button>
            )}
          </div>
          <p id={SAVE_NOTE_ID} className="sr-only">
            שמירה בשרת טרם חוברה.
          </p>
          {!canContinue && (
            <div id={BLOCKERS_ID} className="text-xs leading-5 text-muted">
              <p className="font-medium text-text">המעבר למפת הטיעונים אינו זמין עדיין:</p>
              <ul className="mt-0.5 list-disc space-y-0.5 ps-4">
                {graphBlockers.map((blocker) => (
                  <li key={blocker}>{GRAPH_BLOCKER_MESSAGES[blocker]}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </Card>
  )
}
