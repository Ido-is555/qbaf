import { FileSearch, Target } from 'lucide-react'
import { QUOTE_STATUS_DISPLAY, SIDE_DISPLAY, SIDES } from '../../constants/reviewConfig'
import { STATUS_TONE_TEXT } from '../../constants/statusTones'
import type { AnalysisSession } from '../../types/analysisSession'
import type { QuoteStatus } from '../../types/qbaf'
import { cn } from '../../utils/cn'
import { Card } from '../common/Card'
import { EmptyState } from '../common/EmptyState'

const numberFormat = new Intl.NumberFormat('he-IL')
const QUOTE_STATUSES: QuoteStatus[] = ['found', 'not_found', 'missing', 'not_checked']

/**
 * What the analysis returned, before review: counts taken from the response itself. Scores are not
 * shown here: they belong to the unreviewed extraction and are recalculated after the review.
 */
export function AnalysisResultCard({ session }: { session: AnalysisSession | null }) {
  const result = session?.result ?? null

  return (
    <Card as="section" aria-labelledby="analysis-result-title" className="min-w-0 p-4">
      <h2 id="analysis-result-title" className="text-base font-semibold text-text">
        תוצאות החילוץ
      </h2>
      {!result ? (
        <EmptyState
          icon={FileSearch}
          title="אין עדיין תוצאות"
          description={
            session?.state.status === 'submitting'
              ? 'התוצאות יוצגו כאן כשהשרת ישיב.'
              : 'התוצאות יוצגו כאן לאחר ניתוח מוצלח.'
          }
        />
      ) : (
        <ResultDetails result={result} />
      )}
    </Card>
  )
}

function ResultDetails({ result }: { result: NonNullable<AnalysisSession['result']> }) {
  const { qbaf, summary } = result
  const root = qbaf.nodes.find((node) => node.id === qbaf.root_id)
  const quoteCounts = QUOTE_STATUSES.map((status) => ({ status, count: qbaf.nodes.filter((node) => node.evidence.quote_status === status).length }))
  const errors = qbaf.issues.filter((issue) => issue.severity === 'error').length
  const warnings = qbaf.issues.length - errors

  const tiles = [
    { label: 'טענות', value: summary.counts.claims },
    { label: 'קשרי תמיכה', value: summary.counts.support, className: 'text-success' },
    { label: 'קשרי התקפה', value: summary.counts.attack, className: 'text-danger' },
    { label: 'הערות השרת', value: qbaf.issues.length, note: qbaf.issues.length ? `${numberFormat.format(errors)} שגיאות · ${numberFormat.format(warnings)} אזהרות` : undefined },
  ]

  return (
    <div className="mt-3 space-y-4">
      <ul className="grid grid-cols-2 gap-3 @min-[30rem]:grid-cols-4">
        {tiles.map(({ label, value, className, note }) => (
          <li key={label} className="rounded-xl border border-border/70 bg-surface px-4 py-3">
            <p className="text-xs text-muted">{label}</p>
            <p className={cn('text-lg leading-6 font-semibold text-text', className)}>{numberFormat.format(value)}</p>
            {note && <p className="mt-0.5 text-[0.6875rem] text-muted">{note}</p>}
          </li>
        ))}
      </ul>

      {root && (
        <div className="rounded-lg bg-surface-muted/70 px-3 py-2">
          <p className="flex items-center gap-1.5 text-xs font-medium text-muted">
            <Target className="size-3.5" aria-hidden="true" />
            הטענה המרכזית לפי החילוץ
          </p>
          <p dir="auto" className="mt-0.5 text-sm leading-6 text-text">
            {root.claim_he}
          </p>
        </div>
      )}

      <dl className="grid gap-x-6 gap-y-2 text-sm @min-[30rem]:grid-cols-2">
        <div>
          <dt className="text-xs text-muted">טענות לפי צד</dt>
          <dd className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5">
            {SIDES.filter((side) => summary.counts[side] > 0).map((side) => (
              <span key={side}>
                {SIDE_DISPLAY[side].label}: <span className="font-semibold">{numberFormat.format(summary.counts[side])}</span>
              </span>
            ))}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted">בדיקת הציטוטים</dt>
          <dd className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5">
            {quoteCounts.filter(({ count }) => count > 0).map(({ status, count }) => (
              <span key={status} className={STATUS_TONE_TEXT[QUOTE_STATUS_DISPLAY[status].tone]}>
                {QUOTE_STATUS_DISPLAY[status].label}: <span className="font-semibold">{numberFormat.format(count)}</span>
              </span>
            ))}
          </dd>
        </div>
      </dl>
      <p className="text-xs leading-5 text-muted">
        אלה תוצאות החילוץ האוטומטי, לפני סקירה אנושית. ציוני העוצמה יוצגו רק לאחר אישור הסקירה וחישוב מחדש.
      </p>
    </div>
  )
}
