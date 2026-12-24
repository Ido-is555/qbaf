import { REVIEW_STATUS_DISPLAY } from '../../constants/reviewConfig'
import { STATUS_TONE_TEXT } from '../../constants/statusTones'
import type { ReviewCounts } from '../../types/review'
import { cn } from '../../utils/cn'
import { getReviewProgress } from '../../utils/reviewSelectors'
import { ProgressBar } from '../common/ProgressBar'

interface ReviewProgressProps {
  counts: ReviewCounts
}

const numberFormat = new Intl.NumberFormat('he-IL')
const percentFormat = new Intl.NumberFormat('he-IL', { style: 'percent', maximumFractionDigits: 0 })

/** Progress over claims and relations: reviewed = approved + rejected. No percentage when empty. */
export function ReviewProgress({ counts }: ReviewProgressProps) {
  const progress = getReviewProgress(counts)
  const reviewed = counts.approved + counts.rejected
  const tiles = [
    { key: 'total', label: 'סה״כ פריטים', value: counts.total, className: 'text-text' },
    { key: 'pending', label: 'ממתינים', value: counts.pending, className: STATUS_TONE_TEXT[REVIEW_STATUS_DISPLAY.pending.tone] },
    { key: 'approved', label: 'אושרו', value: counts.approved, className: STATUS_TONE_TEXT[REVIEW_STATUS_DISPLAY.approved.tone] },
    { key: 'rejected', label: 'נדחו', value: counts.rejected, className: STATUS_TONE_TEXT[REVIEW_STATUS_DISPLAY.rejected.tone] },
  ]

  return (
    <div className="@container">
      <div className="grid gap-4 @min-[44rem]:grid-cols-[minmax(0,1fr)_auto] @min-[44rem]:items-center">
        <div className="min-w-0">
          {progress === null ? (
            <p className="text-sm text-muted">אין פריטים לסקירה.</p>
          ) : (
            <>
              <div className="flex items-center gap-3">
                <ProgressBar value={progress} label="התקדמות הסקירה" tone={counts.pending === 0 ? 'success' : 'info'} />
                <span className="w-10 shrink-0 text-end text-sm font-semibold text-text" dir="ltr">
                  {percentFormat.format(progress)}
                </span>
              </div>
              <p className="mt-1 text-xs text-muted">
                {numberFormat.format(reviewed)} מתוך {numberFormat.format(counts.total)} טענות וקשרים נסקרו
                {counts.detachedRelations > 0 &&
                  ` · ${numberFormat.format(counts.detachedRelations)} קשרים יוסרו עם טענות שנדחו ונספרים כנדחים`}
              </p>
            </>
          )}
        </div>
        <dl className="grid grid-cols-4 gap-2">
          {tiles.map(({ key, label, value, className }) => (
            <div key={key} className="min-w-[4.5rem] rounded-lg bg-surface-muted/70 px-3 py-1.5">
              <dt className="text-xs whitespace-nowrap text-muted">{label}</dt>
              <dd className={cn('text-base leading-6 font-semibold', className)}>{numberFormat.format(value)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  )
}
