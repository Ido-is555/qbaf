import { HardDrive, Scale } from 'lucide-react'
import type { ReviewCounts, ReviewSession } from '../../types/review'
import { Card } from '../common/Card'
import { TruncatedText } from '../common/TruncatedText'
import { ItemId } from './ReviewBadges'
import { ReviewProgress } from './ReviewProgress'

interface ReviewOverviewProps {
  session: ReviewSession
  counts: ReviewCounts
}

/** Which document is being reviewed, what the extraction says it is about, the draft marker and progress. */
export function ReviewOverview({ session, counts }: ReviewOverviewProps) {
  const { qbaf } = session.original
  const caseNumbers = qbaf.case_numbers?.filter((value) => value.trim()) ?? []

  return (
    <Card as="section" aria-labelledby="review-overview-title" className="p-4">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h2 id="review-overview-title" className="text-base font-semibold text-text">
            סקירת תוצאות הניתוח
          </h2>
          <div className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-2 text-sm text-muted">
            <span className="shrink-0">מסמך:</span>
            <span className="max-w-[min(28rem,60vw)] min-w-0 font-medium text-text">
              <TruncatedText text={session.filename} />
            </span>
            <span aria-hidden="true">·</span>
            <span className="shrink-0" title="מזהה שנוצר בדפדפן זה; השרת אינו מנפיק מזהה ניתוח">
              הפעלה מקומית <ItemId id={session.analysisSessionId.slice(0, 8)} />
            </span>
          </div>
          {(caseNumbers.length > 0 || qbaf.scope_he) && (
            <p className="mt-1 flex min-w-0 items-start gap-1.5 text-xs leading-5 text-muted">
              <Scale className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              <span className="min-w-0">
                <span className="sr-only">לפי החילוץ: </span>
                {caseNumbers.length > 0 && <bdi className="font-medium text-text">{caseNumbers.join(', ')}</bdi>}
                {caseNumbers.length > 0 && qbaf.scope_he && ' · '}
                {qbaf.scope_he}
              </span>
            </p>
          )}
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-dashed border-warning/50 bg-warning/5 px-2 py-0.5 text-xs font-medium text-warning">
          <HardDrive className="size-3.5" aria-hidden="true" />
          טיוטה בדפדפן · השרת אינו שומר טיוטות
        </span>
      </div>

      <div className="mt-4">
        <ReviewProgress counts={counts} />
      </div>
    </Card>
  )
}
