import { ArrowLeft, CircleX, Info, OctagonX, RotateCcw } from 'lucide-react'
import type { ReactNode } from 'react'
import { NOT_STARTED_STATUS_DISPLAY, SESSION_STATUS_DISPLAY, SYNCHRONOUS_API_NOTE } from '../../constants/agentConfig'
import { START_BLOCKER_MESSAGES } from '../../constants/analysisConfig'
import { API_BASE_URL } from '../../constants/apiConfig'
import { ROUTES } from '../../constants/routes'
import { useAnalysisSessionStore } from '../../stores/analysisSessionStore'
import type { AnalysisSession } from '../../types/analysisSession'
import type { SelectedDocument } from '../../types/document'
import { getStartReadiness } from '../../utils/analysisReadiness'
import { formatDuration, formatTimestamp, getDuration } from '../../utils/formatTime'
import { DocumentStatusBadge } from '../analysis/DocumentStatusBadge'
import { Button, ButtonLink } from '../common/Button'
import { Card } from '../common/Card'
import { StatusBadge } from '../common/StatusBadge'
import { TruncatedText } from '../common/TruncatedText'

type AnalysisOverviewProps =
  /** A document chosen on this computer that has not been sent. */
  | { mode: 'local'; document: SelectedDocument }
  /** The current analysis run. */
  | { mode: 'session'; session: AnalysisSession; reviewReady: boolean; now: number }

const CONTINUE_NOTE_ID = 'continue-to-review-note'

export function AnalysisOverview(props: AnalysisOverviewProps) {
  const statusDisplay = props.mode === 'session' ? SESSION_STATUS_DISPLAY[props.session.state.status] : NOT_STARTED_STATUS_DISPLAY
  const canContinue = props.mode === 'session' && props.reviewReady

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

      {props.mode === 'local' ? <LocalDocumentDetails document={props.document} /> : <SessionDetails session={props.session} now={props.now} />}

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3">
        <ButtonLink to={ROUTES.newAnalysis} variant="secondary">
          חזרה לניתוח חדש
        </ButtonLink>
        {canContinue ? (
          <ButtonLink to={ROUTES.review} icon={ArrowLeft}>
            המשך לסקירת טענות
          </ButtonLink>
        ) : (
          <>
            <Button disabled aria-describedby={CONTINUE_NOTE_ID}>
              המשך לסקירת טענות
            </Button>
            <span id={CONTINUE_NOTE_ID} className="text-xs text-muted">
              יתאפשר לאחר שתתקבל מהשרת תשובה תקינה לניתוח.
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

function LocalDocumentDetails({ document }: { document: SelectedDocument }) {
  const readiness = getStartReadiness({ source: 'upload', document, apiConfigured: API_BASE_URL !== null, analysisRunning: false })
  const reason = readiness.canStart ? null : START_BLOCKER_MESSAGES[readiness.blocker]

  return (
    <>
      <dl className="mt-3">
        <Fact label="מסמך שנבחר">
          <span className="flex min-w-0 items-center gap-2">
            <TruncatedText text={document.file.name} />
            <DocumentStatusBadge status={document.status} />
          </span>
          <span className="mt-0.5 block text-xs font-normal text-muted">נבחר במחשב זה · טרם נשלח לשרת</span>
        </Fact>
      </dl>
      <p className="mt-3 flex items-start gap-2 rounded-lg bg-surface-muted px-3 py-2 text-sm leading-6 text-muted">
        <Info className="mt-1 size-4 shrink-0" aria-hidden="true" />
        <span>
          הניתוח טרם התחיל.
          {reason && ` ${reason}`}
        </span>
      </p>
    </>
  )
}

function SessionDetails({ session, now }: { session: AnalysisSession; now: number }) {
  const retry = useAnalysisSessionStore((state) => state.retry)
  const cancel = useAnalysisSessionStore((state) => state.cancel)
  const { state } = session
  const endedAt =
    state.status === 'succeeded' ? state.receivedAt : state.status === 'failed' ? state.failedAt : state.status === 'cancelled' ? state.cancelledAt : undefined
  const elapsed = getDuration(session.sentAt, endedAt, now)
  const sentAt = formatTimestamp(session.sentAt, now)

  return (
    <>
      <dl className="mt-3 grid gap-x-6 gap-y-3 @min-[36rem]:grid-cols-2 @min-[52rem]:grid-cols-4">
        <Fact label="מסמך">
          <TruncatedText text={session.filename} />
        </Fact>
        <Fact label="מזהה הפעלה (מקומי)">
          <bdi dir="ltr" className="font-mono text-xs" title="נוצר בדפדפן זה; השרת אינו מנפיק מזהה ניתוח">
            {session.id.slice(0, 8)}
          </bdi>
        </Fact>
        <Fact label={session.attempt > 1 ? `נשלח (ניסיון ${session.attempt})` : 'נשלח'}>
          {sentAt ? <time dateTime={session.sentAt}>{sentAt}</time> : '—'}
        </Fact>
        <Fact label={state.status === 'submitting' ? 'ממתין לתשובה' : 'משך הבקשה'}>{elapsed !== null ? formatDuration(elapsed) : '—'}</Fact>
      </dl>

      {state.status === 'submitting' && (
        <div className="mt-4 flex flex-wrap items-start justify-between gap-3 rounded-lg bg-accent/5 px-3 py-2.5">
          <p className="flex min-w-0 flex-1 items-start gap-2 text-sm leading-6 text-text">
            <Info className="mt-1 size-4 shrink-0 text-accent" aria-hidden="true" />
            {SYNCHRONOUS_API_NOTE}
          </p>
          <Button size="sm" variant="secondary" icon={OctagonX} onClick={cancel}>
            ביטול הבקשה
          </Button>
        </div>
      )}

      {state.status === 'failed' && (
        <div role="alert" className="mt-4 rounded-lg border border-danger/30 bg-danger/5 px-3 py-2.5">
          <p className="flex items-start gap-2 text-sm leading-6 text-danger">
            <CircleX className="mt-1 size-4 shrink-0" aria-hidden="true" />
            <span dir="auto" className="min-w-0 break-words">
              {state.failure.status ? `הניתוח נכשל (${state.failure.status}): ` : 'הניתוח נכשל: '}
              {state.failure.message}
            </span>
          </p>
          {state.failure.technical && (
            <details className="mt-1 text-xs text-muted">
              <summary className="cursor-pointer">פרטים טכניים</summary>
              <p dir="ltr" className="mt-1 font-mono break-words">
                {state.failure.technical}
              </p>
            </details>
          )}
          <div className="mt-2">
            <Button size="sm" icon={RotateCcw} onClick={retry}>
              ניסיון חוזר
            </Button>
          </div>
        </div>
      )}

      {state.status === 'cancelled' && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-surface-muted px-3 py-2.5 text-sm text-muted">
          <span>הבקשה בוטלה. אם השרת ישיב בכל זאת, התשובה לא תוצג.</span>
          <Button size="sm" icon={RotateCcw} onClick={retry}>
            שליחה מחדש
          </Button>
        </div>
      )}
    </>
  )
}
