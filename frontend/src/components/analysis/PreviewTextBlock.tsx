import { Info } from 'lucide-react'
import { PREVIEW_MAX_CHARS } from '../../constants/documentConfig'
import { cn } from '../../utils/cn'

interface PreviewTextBlockProps {
  text: string
  label: string
  variant: 'prose' | 'code'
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
export function PreviewTextBlock({ text, label, variant }: PreviewTextBlockProps) {
  const isTruncated = text.length > PREVIEW_MAX_CHARS
  const visibleText = isTruncated ? text.slice(0, PREVIEW_MAX_CHARS) : text

  return (
    <div className="flex h-preview flex-col">
      <pre
        // Prose follows the document's own direction; JSON syntax always reads left to right.
        dir={variant === 'prose' ? 'auto' : 'ltr'}
        tabIndex={0}
        aria-label={label}
        className={cn(
          'min-h-0 flex-1 overflow-auto whitespace-pre-wrap break-words px-5 py-4 text-text',
          'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent',
          VARIANT_CLASSES[variant],
        )}
      >
        {visibleText}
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
