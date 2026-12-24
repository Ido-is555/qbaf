import { HardDrive, Info, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { useReviewStore } from '../../stores/reviewStore'
import type { ReviewCounts, ReviewSession } from '../../types/review'
import { Button } from '../common/Button'
import { Card } from '../common/Card'
import { TruncatedText } from '../common/TruncatedText'
import { DeleteConfirmationDialog } from './DeleteConfirmationDialog'
import { ItemId } from './ReviewBadges'
import { ReviewProgress } from './ReviewProgress'

interface ReviewOverviewProps {
  session: ReviewSession
  counts: ReviewCounts
}

/** Which analysis and document are being reviewed, the draft marker and progress. */
export function ReviewOverview({ session, counts }: ReviewOverviewProps) {
  const { document } = session.original

  return (
    <Card as="section" aria-labelledby="review-overview-title" className="p-4">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h2 id="review-overview-title" className="text-base font-semibold text-text">
            סקירת תוצאות החילוץ
          </h2>
          <div className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-2 text-sm text-muted">
            <span className="shrink-0">מסמך:</span>
            <span className="max-w-[min(28rem,60vw)] min-w-0 font-medium text-text">
              <TruncatedText text={document.name} />
            </span>
            <span aria-hidden="true">·</span>
            <span className="shrink-0">
              ניתוח <ItemId id={session.analysisId} />
            </span>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-dashed border-warning/50 bg-warning/5 px-2 py-0.5 text-xs font-medium text-warning">
          <HardDrive className="size-3.5" aria-hidden="true" />
          טיוטה מקומית · לא נשמרה בשרת
        </span>
      </div>

      {session.incoming && <IncomingVersionNotice changeCount={session.changes.length} />}
      {counts.total === 0 && (
        <p className="mt-3 flex items-start gap-2 rounded-lg bg-surface-muted px-3 py-2 text-sm text-muted">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          תוצאות החילוץ התקבלו, אך לא חולצו מהמסמך טענות, ראיות או קשרים. ניתן להוסיף פריטים ידנית.
        </p>
      )}

      <div className="mt-4">
        <ReviewProgress counts={counts} />
      </div>
    </Card>
  )
}

/** A newer extraction arrived while the draft had changes: never applied without consent. */
function IncomingVersionNotice({ changeCount }: { changeCount: number }) {
  const applyIncoming = useReviewStore((state) => state.applyIncoming)
  const [confirming, setConfirming] = useState(false)

  return (
    <div role="status" className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-accent/30 bg-accent/5 px-3 py-2 text-sm">
      <p className="flex items-start gap-2 text-text">
        <RefreshCw className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />
        התקבלה מהשרת גרסה חדשה של תוצאות החילוץ. הטיוטה שלך לא שונתה.
      </p>
      <Button size="sm" variant="secondary" onClick={() => setConfirming(true)}>
        טעינת הגרסה החדשה
      </Button>
      {confirming && (
        <DeleteConfirmationDialog
          title="טעינת הגרסה החדשה"
          confirmLabel="טעינה ומחיקת הטיוטה"
          canConfirm
          onConfirm={() => {
            applyIncoming()
            setConfirming(false)
          }}
          onClose={() => setConfirming(false)}
        >
          טעינת הגרסה החדשה תחליף את הטיוטה ותמחק {changeCount} פעולות סקירה שטרם נשמרו בשרת.
        </DeleteConfirmationDialog>
      )}
    </div>
  )
}
