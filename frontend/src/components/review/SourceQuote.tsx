import { Info, LocateFixed, Quote, TriangleAlert } from 'lucide-react'
import { QUOTE_DISCLAIMER } from '../../constants/reviewConfig'
import { Button } from '../common/Button'
import { QuoteStatusBadge } from './ReviewBadges'
import type { QuoteInfo } from './reviewListTypes'

interface SourceQuoteProps {
  quote: string
  info: QuoteInfo
  /** Shows the "quote is not proof" note (in the evidence view). */
  showDisclaimer?: boolean
}

const LOCATION_NOTE: Partial<Record<QuoteInfo['location'], string>> = {
  mismatch:
    'השרת איתר את הציטוט, אך הטקסט במיקום שדווח אינו זהה לו אות באות (למשל ברווחים, בניקוד או בסוג המירכאות), ולכן הוא אינו מסומן במסמך.',
  'beyond-preview': 'הציטוט נמצא מעבר לחלק המסמך שמוצג בתצוגה, ולכן אינו מסומן.',
}

/**
 * A claim's quote exactly as given, with the backend's check result. A missing quote is stated,
 * never reconstructed; page and paragraph numbers are not part of the API and are never shown.
 */
export function SourceQuote({ quote, info, showDisclaimer = false }: SourceQuoteProps) {
  const note = LOCATION_NOTE[info.location]

  return (
    <div className="mt-2 rounded-lg bg-surface-muted/70 px-3 py-2">
      {quote.trim() ? (
        <blockquote className="flex gap-2 text-sm leading-6 text-text">
          <Quote className="mt-1 size-3.5 shrink-0 text-muted" aria-hidden="true" />
          <span className="sr-only">ציטוט מהמסמך: </span>
          <span dir="auto" className="min-w-0 break-words whitespace-pre-wrap">
            {quote}
          </span>
        </blockquote>
      ) : (
        <p className="text-xs text-muted">לא סופק ציטוט מהמסמך.</p>
      )}
      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <span>
          <span className="sr-only">בדיקת הציטוט: </span>
          <QuoteStatusBadge status={info.status} />
        </span>
        {info.onLocate && (
          <Button size="sm" variant="ghost" icon={LocateFixed} onClick={info.onLocate}>
            הצגה במסמך
          </Button>
        )}
      </div>
      {note && (
        <p className="mt-1.5 flex items-start gap-1.5 text-xs leading-5 text-warning">
          <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          {note}
        </p>
      )}
      {showDisclaimer && info.status === 'found' && (
        <p className="mt-1 flex items-start gap-1.5 text-xs leading-5 text-muted">
          <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          {QUOTE_DISCLAIMER}
        </p>
      )}
    </div>
  )
}
