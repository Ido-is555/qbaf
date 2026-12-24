import { Info } from 'lucide-react'
import { PREVIEW_MAX_CHARS } from '../../constants/documentConfig'
import { cn } from '../../utils/cn'
import type { TextRange } from '../../utils/sourceReference'

interface PreviewTextBlockProps {
  text: string
  label: string
  variant: 'prose' | 'code'
  /** A reliably located passage to mark and scroll to. Ignored when outside the displayed text. */
  highlight?: TextRange | null
}

const numberFormat = new Intl.NumberFormat('he-IL')

const VARIANT_CLASSES = {
  prose: 'font-sans text-sm leading-7',
  code: 'font-mono text-xs leading-5',
} as const

/**
 * Plain-text view filling the preview height, scrolling inside. Content is rendered as a text node,
 * never as HTML. Very long content is truncated for display only.
 */
export function PreviewTextBlock({ text, label, variant, highlight = null }: PreviewTextBlockProps) {
  const isTruncated = text.length > PREVIEW_MAX_CHARS
  const visibleText = isTruncated ? text.slice(0, PREVIEW_MAX_CHARS) : text
  const range = highlight && highlight.start < highlight.end && highlight.end <= visibleText.length ? highlight : null

  return (
    <div className="flex h-preview flex-col">
      <pre
        // Prose follows the document's own direction; JSON syntax always reads left to right.
        dir={variant === 'prose' ? 'auto' : 'ltr'}
        tabIndex={0}
        aria-label={label}
        className={cn(
          'relative min-h-0 flex-1 overflow-auto whitespace-pre-wrap break-words px-5 py-4 text-text',
          'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent',
          VARIANT_CLASSES[variant],
        )}
      >
        {range ? (
          <>
            {visibleText.slice(0, range.start)}
            <mark
              key={`${range.start}-${range.end}`}
              ref={scrollIntoContainer}
              className="rounded-sm bg-defendant/25 text-text ring-2 ring-defendant/40"
            >
              {visibleText.slice(range.start, range.end)}
            </mark>
            {visibleText.slice(range.end)}
          </>
        ) : (
          visibleText
        )}
      </pre>
      {isTruncated && (
        <p className="flex shrink-0 items-center gap-1.5 border-t border-border px-5 py-2.5 text-xs text-muted">
          <Info className="size-3.5 shrink-0" aria-hidden="true" />
          התצוגה המקדימה מוגבלת ל־{numberFormat.format(PREVIEW_MAX_CHARS)} התווים הראשונים. הקובץ עצמו
          לא קוצר.
        </p>
      )}
    </div>
  )
}

/** Centres a newly marked passage inside its scrolling block, without scrolling the page. */
function scrollIntoContainer(mark: HTMLElement | null) {
  const container = mark?.parentElement
  if (!mark || !container) return
  container.scrollTop = Math.max(0, mark.offsetTop - container.clientHeight / 3)
}
