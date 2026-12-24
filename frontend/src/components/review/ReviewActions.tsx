import { ArrowLeft, Calculator, CircleX, HardDrive, History, LoaderCircle, RotateCcw } from 'lucide-react'
import {
  EVALUATE_BLOCKER_MESSAGES,
  LOCAL_DRAFT_NOTICE,
  PENDING_MESSAGE,
  ROOT_STRENGTH_NOTE,
} from '../../constants/reviewConfig'
import { ROUTES } from '../../constants/routes'
import { useReviewStore } from '../../stores/reviewStore'
import type { EvaluateBlocker, ReviewCounts, ReviewIssue, ReviewSession, ReviewTab } from '../../types/review'
import { formatTimestamp } from '../../utils/formatTime'
import { isDetached, isEvaluationCurrent, rejectedClaimIds } from '../../utils/reviewSelectors'
import { Button, ButtonLink } from '../common/Button'
import { Card } from '../common/Card'
import { ReviewValidationSummary } from './ReviewValidationSummary'

interface ReviewActionsProps {
  session: ReviewSession
  counts: ReviewCounts
  issues: ReviewIssue[]
  evaluateBlockers: EvaluateBlocker[]
  onLocateIssue: (issue: Pick<ReviewIssue, 'tab' | 'entityId'>) => void
  onShowPending: (tab: ReviewTab, id: string) => void
}

const numberFormat = new Intl.NumberFormat('he-IL')
const scoreFormat = new Intl.NumberFormat('he-IL', { minimumFractionDigits: 2, maximumFractionDigits: 4 })
const BLOCKERS_ID = 'evaluate-blockers'
const CONTINUE_NOTE_ID = 'continue-to-graph-note'

/**
 * Below the workspace: validation, then "אישור וחישוב מחדש" (POST /api/evaluate) and its result.
 * Continuing to the graph needs a successful evaluation of the draft exactly as it is now.
 */
export function ReviewActions({ session, counts, issues, evaluateBlockers, onLocateIssue, onShowPending }: ReviewActionsProps) {
  const evaluate = useReviewStore((state) => state.evaluate)
  const { evaluation, evaluated } = session
  const submitting = evaluation.status === 'submitting'
  const current = isEvaluationCurrent(session)
  const canEvaluate = evaluateBlockers.length === 0
  const failed = evaluation.status === 'failed' ? evaluation : null

  const firstPending = (): { tab: ReviewTab; id: string } | null => {
    const claim = session.items.claim.find((node) => node.reviewStatus === 'pending')
    if (claim) return { tab: 'claim', id: claim.id }
    const rejected = rejectedClaimIds(session.items)
    const relation = session.items.relation.find((edge) => edge.reviewStatus === 'pending' && !isDetached(edge, rejected))
    return relation ? { tab: 'relation', id: relation.id } : null
  }
  const pending = counts.pending > 0 ? firstPending() : null

  return (
    <Card className="@container p-4">
      <div className="grid gap-5 @min-[52rem]:grid-cols-[minmax(0,1fr)_minmax(17rem,24rem)]">
        <ReviewValidationSummary session={session} issues={issues} onLocate={onLocateIssue} />

        <div className="space-y-3 @min-[52rem]:border-s @min-[52rem]:border-border @min-[52rem]:ps-5">
          <section aria-labelledby="evaluate-title" className="space-y-2">
            <h2 id="evaluate-title" className="flex items-center gap-1.5 text-base font-semibold text-text">
              <Calculator className="size-4 text-muted" aria-hidden="true" />
              חישוב הגרף המאושר
            </h2>

            {pending && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-text">
                <span>
                  {[
                    counts.byType.claim.pending > 0 && PENDING_MESSAGE.claim(numberFormat.format(counts.byType.claim.pending)),
                    counts.byType.relation.pending > 0 && PENDING_MESSAGE.relation(numberFormat.format(counts.byType.relation.pending)),
                  ]
                    .filter(Boolean)
                    .join(' ')}
                </span>
                <Button size="sm" variant="ghost" onClick={() => onShowPending(pending.tab, pending.id)}>
                  הצגת הממתינים
                </Button>
              </div>
            )}

            <Button
              icon={submitting ? LoaderCircle : failed ? RotateCcw : Calculator}
              onClick={() => evaluate()}
              disabled={!canEvaluate}
              aria-describedby={canEvaluate ? undefined : BLOCKERS_ID}
            >
              {submitting ? 'מחשב מחדש…' : failed ? 'ניסיון חוזר: אישור וחישוב מחדש' : 'אישור וחישוב מחדש'}
            </Button>

            {!canEvaluate && !submitting && (
              <div id={BLOCKERS_ID} className="text-xs leading-5 text-muted">
                <p className="font-medium text-text">החישוב אינו זמין עדיין:</p>
                <ul className="mt-0.5 list-disc space-y-0.5 ps-4">
                  {evaluateBlockers.map((blocker) => (
                    <li key={blocker}>{EVALUATE_BLOCKER_MESSAGES[blocker]}</li>
                  ))}
                </ul>
              </div>
            )}

            <p className="sr-only" aria-live="polite">
              {submitting ? 'החישוב מתבצע.' : current ? 'החישוב הושלם.' : failed ? 'החישוב נכשל.' : ''}
            </p>

            {failed && (
              <div role="alert" className="rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger">
                <p className="flex items-start gap-2">
                  <CircleX className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span dir="auto" className="min-w-0 break-words">
                    החישוב נכשל: {failed.failure.message}
                  </span>
                </p>
                <p className="mt-1 text-xs text-text">הטיוטה והשינויים שלך נשמרו. ניתן לתקן ולנסות שוב.</p>
              </div>
            )}

            {current && evaluated && <EvaluatedResultBox session={session} />}

            {evaluated && !current && (
              <p className="flex items-start gap-1.5 rounded-lg bg-warning/5 px-3 py-2 text-xs leading-5 text-warning">
                <History className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                הטיוטה השתנתה מאז החישוב האחרון, ולכן תוצאתו אינה מוצגת ואינה משמשת. יש לחשב מחדש.
              </p>
            )}

            {current ? (
              <ButtonLink to={ROUTES.graph} icon={ArrowLeft}>
                המשך למפת הטיעונים
              </ButtonLink>
            ) : (
              <>
                <Button variant="secondary" disabled aria-describedby={CONTINUE_NOTE_ID}>
                  המשך למפת הטיעונים
                </Button>
                <p id={CONTINUE_NOTE_ID} className="text-xs text-muted">
                  יתאפשר לאחר חישוב מחדש מוצלח של הטיוטה הנוכחית.
                </p>
              </>
            )}
          </section>

          <section aria-labelledby="draft-status-title" className="border-t border-border pt-3">
            <h2 id="draft-status-title" className="flex items-center gap-1.5 text-sm font-semibold text-text">
              <HardDrive className="size-4 text-muted" aria-hidden="true" />
              טיוטה בזיכרון הדפדפן
            </h2>
            <p className="mt-1 text-sm text-text" aria-live="polite">
              {session.changes.length === 0
                ? 'אין שינויים ביחס לתשובת השרת.'
                : `${numberFormat.format(session.changes.length)} פעולות סקירה נרשמו בטיוטה.`}
            </p>
            <p className="mt-1 text-xs leading-5 text-muted">{LOCAL_DRAFT_NOTICE}</p>
          </section>
        </div>
      </div>
    </Card>
  )
}

/** The recalculated result for the current draft. Scores are the backend's; nothing is computed here. */
function EvaluatedResultBox({ session }: { session: ReviewSession }) {
  if (!isEvaluationCurrent(session)) return null
  const { response, receivedAt } = session.evaluated
  const { summary } = response
  const time = formatTimestamp(receivedAt)

  return (
    <div role="status" className="rounded-lg border border-success/30 bg-success/5 px-3 py-2.5 text-sm">
      <p className="font-medium text-success">החישוב מחדש הושלם{time && <> בשעה <time dateTime={receivedAt}>{time}</time></>}.</p>
      <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1">
        <dt className="text-xs text-muted">עוצמת הטענה המרכזית</dt>
        <dd className="text-sm font-semibold text-text" dir="ltr">
          {scoreFormat.format(summary.root_strength)}
        </dd>
        <dt className="text-xs text-muted">נטיית המודל</dt>
        <dd className="text-sm font-semibold text-text">{summary.leaning_he || '—'}</dd>
        <dt className="text-xs text-muted">טענות וקשרים בחישוב</dt>
        <dd className="text-sm text-text">
          {numberFormat.format(summary.counts.claims)} טענות · {numberFormat.format(summary.counts.support + summary.counts.attack)} קשרים
        </dd>
      </dl>
      <p className="mt-2 text-xs leading-5 text-muted">{ROOT_STRENGTH_NOTE}</p>
      {!summary.converged && (
        <p className="mt-1 text-xs leading-5 text-danger">השרת דיווח שהחישוב לא התייצב (מעגל בגרף). אין להסתמך על התוצאה.</p>
      )}
    </div>
  )
}
