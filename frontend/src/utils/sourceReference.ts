/** A range in a JavaScript string: UTF-16 code units, start inclusive, end exclusive. */
export interface TextRange {
  start: number
  end: number
}

/**
 * Converts code-point offsets (Python string indices, as the backend returns in evidence.start/end)
 * to UTF-16 offsets for String.prototype.slice. They differ only after a character outside the Basic
 * Multilingual Plane (emoji, some symbols), which takes two UTF-16 units but one code point.
 * Returns null when an offset lies beyond the text.
 */
export function codePointRangeToUtf16(text: string, start: number, end: number): TextRange | null {
  if (!/[\uD800-\uDFFF]/.test(text)) return end <= text.length ? { start, end } : null

  let codePoints = 0
  let utf16Start: number | null = null
  let index = 0
  while (index <= text.length) {
    if (codePoints === start) utf16Start = index
    if (codePoints === end) return utf16Start === null ? null : { start: utf16Start, end: index }
    if (index === text.length) break
    index += (text.codePointAt(index) ?? 0) > 0xffff ? 2 : 1
    codePoints += 1
  }
  return null
}

export type QuoteLocation =
  /** The backend's position selects exactly the quoted text: safe to highlight. */
  | { kind: 'exact'; range: TextRange }
  /**
   * The backend found the quote, but the text at its position is not identical (the backend matches
   * ignoring spacing, vowel marks and quotation-mark styles). Not highlighted.
   */
  | { kind: 'mismatch' }
  /** No usable position: quote not found, missing, not checked, edited, offsets absent, or no text. */
  | { kind: 'none' }

/**
 * Where to highlight a quote. Only the backend's offsets are used, converted from code points, and
 * only when the text there is exactly the quote. A quote is never searched for or guessed.
 */
export function locateQuote(text: string, quote: string, start: number | undefined, end: number | undefined): QuoteLocation {
  if (!text || !quote || start === undefined || end === undefined || !(start < end)) return { kind: 'none' }
  const range = codePointRangeToUtf16(text, start, end)
  if (!range) return { kind: 'mismatch' }
  return text.slice(range.start, range.end) === quote ? { kind: 'exact', range } : { kind: 'mismatch' }
}

/**
 * How a quote can be shown in a document view that displays only the first `displayLimit` UTF-16
 * units of the text (documentConfig.PREVIEW_MAX_CHARS):
 * - `exact`: highlight `range`;
 * - `beyond-preview`: exact, but after the displayed part, so it cannot be marked;
 * - `mismatch` / `none`: as in locateQuote. Nothing is highlighted.
 */
export type QuoteHighlight = QuoteLocation | { kind: 'beyond-preview' }

export function resolveQuoteHighlight(
  text: string,
  quote: string,
  start: number | undefined,
  end: number | undefined,
  displayLimit: number,
): QuoteHighlight {
  const location = locateQuote(text, quote, start, end)
  if (location.kind === 'exact' && location.range.end > displayLimit) return { kind: 'beyond-preview' }
  return location
}
