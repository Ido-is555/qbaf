import { ArrowLeft, Info } from 'lucide-react'
import type { ReactNode } from 'react'
import {
  ANALYSIS_STATUS_DISPLAY,
  NOT_STARTED_STATUS_DISPLAY,
  REVIEW_BLOCKER_MESSAGES,
} from '../../constants/agentConfig'
import { START_BLOCKER_MESSAGES } from '../../constants/analysisConfig'
import { ROUTES } from '../../constants/routes'
import { ANALYSIS_BACKEND_AVAILABLE } from '../../services/analysisService'
import type { SelectedDocument } from '../../types/document'
import type { ExecutionSnapshot, OverallProgress } from '../../types/execution'
import { getDuration, type ReviewReadiness } from '../../utils/agentExecution'
import { getStartReadiness } from '../../utils/analysisReadiness'
import { formatDuration, formatTimestamp } from '../../utils/formatTime'
import { DocumentStatusBadge } from '../analysis/DocumentStatusBadge'
import { Button, ButtonLink } from '../common/Button'
import { Card } from '../common/Card'
import { StatusBadge } from '../common/StatusBadge'
import { TruncatedText } from '../common/TruncatedText'
import { AnalysisProgress } from './AnalysisProgress'

type AnalysisOverviewProps =
  /** A document chosen on this computer that has not been submitted. */
  | { mode: 'local'; document: SelectedDocument }
  /** An analysis the backend accepted; `snapshot` is null until the first update arrives. */
  | {
      mode: 'submitted'
      documentName: string
      snapshot: ExecutionSnapshot | null
      progress: OverallProgress | null
      /** Completed AND results confirmed available; never inferred from completion alone. */
      review: ReviewReadiness
      now: number
    }

const CONTINUE_NOTE_ID = 'continue-to-review-note'

export function AnalysisOverview(props: AnalysisOverviewProps) {
  const statusDisplay =
    props.mode === 'submitted' && props.snapshot
      ? ANALYSIS_STATUS_DISPLAY[props.snapshot.status]
      : NOT_STARTED_STATUS_DISPLAY
  const review: ReviewReadiness =
    props.mode === 'submitted' ? props.review : { canContinue: false, reason: 'not-completed' }

  return (
    <Card as="section" aria-labelledby="analysis-overview-title" className="@container p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 id="analysis-overview-title" className="text-base font-semibold text-text">
          הניתוח הנוכחי
        </h2>
        <span aria-live="polite">
          <span className="sr-only">סטטוס הניתוח: </span>
          <StatusBadge {...statusDisplay} />
        </span>
      </div>

      {props.mode === 'local' ? <LocalDocumentDetails document={props.document} /> : <SubmittedDetails {...props} />}

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3">
        <ButtonLink to={ROUTES.newAnalysis} variant="secondary">
          חזרה לניתוח חדש
        </ButtonLink>
        {review.canContinue ? (
          <ButtonLink to={ROUTES.review} icon={ArrowLeft}>
            המשך לסקירת טענות
          </ButtonLink>
        ) : (
          <>
            <Button disabled aria-describedby={CONTINUE_NOTE_ID}>
              המשך לסקירת טענות
            </Button>
            <span id={CONTINUE_NOTE_ID} className="text-xs text-muted">
              {REVIEW_BLOCKER_MESSAGES[review.reason]}
            </span>
          </>
        )}
      </div>
    </Card>
  )
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium text-text">{children}</dd>
    </div>
  )
}

const NOT_REPORTED = <span className="font-normal text-muted">לא דווח</span>

function LocalDocumentDetails({ document }: { document: SelectedDocument }) {
  const readiness = getStartReadiness({
    source: 'upload',
    document,
    backendAvailable: ANALYSIS_BACKEND_AVAILABLE,
  })
  const reason = readiness.canStart ? null : START_BLOCKER_MESSAGES[readiness.blocker]

  return (
    <>
      <dl className="mt-3">
        <Fact label="מסמך שנבחר">
          <span className="flex min-w-0 items-center gap-2">
            <TruncatedText text={document.file.name} />
            <DocumentStatusBadge status={document.status} />
          </span>
          <span className="mt-0.5 block text-xs font-normal text-muted">
            נבחר במחשב זה · טרם נשלח לשרת
          </span>
        </Fact>
      </dl>
      <p className="mt-3 flex items-start gap-2 rounded-lg bg-surface-muted px-3 py-2 text-sm leading-6 text-muted">
        <Info className="mt-1 size-4 shrink-0" aria-hidden="true" />
        <span>
          הניתוח טרם התחיל, ולכן אין עדיין נתוני סוכנים להצגה.
          {reason && ` ${reason}`}
        </span>
      </p>
    </>
  )
}

function SubmittedDetails({
  documentName,
  snapshot,
  progress,
  now,
}: Extract<AnalysisOverviewProps, { mode: 'submitted' }>) {
  const startedAt = formatTimestamp(snapshot?.startedAt, now)
  const elapsed = snapshot ? getDuration(snapshot.startedAt, snapshot.completedAt, now) : null

  return (
    <>
      <dl className="mt-3 grid gap-x-6 gap-y-3 @min-[36rem]:grid-cols-2 @min-[52rem]:grid-cols-4">
        <Fact label="מסמך בניתוח">
          <TruncatedText text={documentName} />
          <span className="mt-0.5 block text-xs font-normal text-muted">נשלח לשרת הניתוח</span>
        </Fact>
        <Fact label="שלב נוכחי">{snapshot?.stage ? <TruncatedText text={snapshot.stage} /> : NOT_REPORTED}</Fact>
        <Fact label="שעת התחלה">{startedAt ? <time dateTime={snapshot?.startedAt}>{startedAt}</time> : NOT_REPORTED}</Fact>
        <Fact label="זמן שחלף">{elapsed !== null ? formatDuration(elapsed) : NOT_REPORTED}</Fact>
      </dl>
      <div className="mt-4">
        {snapshot && progress ? (
          <AnalysisProgress progress={progress} completed={snapshot.status === 'completed'} />
        ) : (
          <p className="text-sm text-muted">הניתוח התקבל בשרת. ממתין לעדכון ראשון על מצב הביצוע.</p>
        )}
      </div>
    </>
  )
}
