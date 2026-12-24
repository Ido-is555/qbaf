import { LocateFixed, MapPin, Quote } from 'lucide-react'
import type { SourceReference } from '../../types/argumentation'
import { formatSourceLocation } from '../../utils/sourceReference'
import { Button } from '../common/Button'

interface SourceQuoteProps {
  source: SourceReference | undefined
  /** Present only when the quote can be located reliably in the displayed document. */
  onLocate?: () => void
}

/**
 * The supplied quote and location, exactly as received. A missing quote is stated, never
 * reconstructed from the document.
 */
export function SourceQuote({ source, onLocate }: SourceQuoteProps) {
  const location = formatSourceLocation(source)

  return (
    <div className="mt-2 rounded-lg bg-surface-muted/70 px-3 py-2">
      {source?.quote ? (
        <blockquote className="flex gap-2 text-sm leading-6 text-text">
          <Quote className="mt-1 size-3.5 shrink-0 text-muted" aria-hidden="true" />
          <span className="sr-only">ציטוט מהמסמך: </span>
          <span dir="auto" className="min-w-0 break-words">
            {source.quote}
          </span>
        </blockquote>
      ) : (
        <p className="text-xs text-muted">לא סופק ציטוט מהמסמך.</p>
      )}
      {(location || onLocate) && (
        <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          {location ? (
            <span className="inline-flex items-center gap-1 text-xs text-muted">
              <MapPin className="size-3.5" aria-hidden="true" />
              {location}
            </span>
          ) : (
            <span />
          )}
          {onLocate && (
            <Button size="sm" variant="ghost" icon={LocateFixed} onClick={onLocate}>
              הצגה במסמך
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
