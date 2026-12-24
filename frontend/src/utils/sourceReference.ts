import type { SourceReference } from '../types/argumentation'

export interface TextRange {
  start: number
  end: number
}

/**
 * Locates a quote in the document text, only when that is reliable:
 *   - the supplied offsets select exactly the quoted text, or
 *   - the quote occurs exactly once in the text.
 * Anything else (no quote, offsets that disagree with it, several occurrences) returns null, and
 * the UI shows the quote without highlighting. Offsets without a quote are not trusted on their own.
 */
export function resolveQuoteRange(text: string, source: SourceReference | undefined): TextRange | null {
  const quote = source?.quote
  if (!quote) return null

  const { charStart: start, charEnd: end } = source
  if (Number.isInteger(start) && Number.isInteger(end) && text.slice(start, end) === quote) {
    return { start: start!, end: end! }
  }

  const first = text.indexOf(quote)
  if (first === -1 || text.indexOf(quote, first + 1) !== -1) return null
  return { start: first, end: first + quote.length }
}

const numberFormat = new Intl.NumberFormat('he-IL')

/** "עמ׳ 3 · פסקה 12", from whatever location fields were supplied; null when none were. */
export function formatSourceLocation(source: SourceReference | undefined): string | null {
  if (!source) return null
  const parts: string[] = []
  if (Number.isInteger(source.page) && source.page! > 0) parts.push(`עמ׳ ${numberFormat.format(source.page!)}`)
  if (source.paragraph !== undefined && String(source.paragraph).trim()) parts.push(`פסקה ${String(source.paragraph).trim()}`)
  return parts.length > 0 ? parts.join(' · ') : null
}
