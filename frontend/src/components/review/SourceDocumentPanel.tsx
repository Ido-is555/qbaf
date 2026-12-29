import type { ReactNode } from 'react'
import { Maximize2, Minimize2, ShieldCheck } from 'lucide-react'
import { useFullscreen } from '../../hooks/useFullscreen'
import type { TextRange } from '../../utils/sourceReference'
import { PreviewTextBlock } from '../analysis/PreviewTextBlock'
import { Button } from '../common/Button'
import { Card } from '../common/Card'
import { TruncatedText } from '../common/TruncatedText'
import { cn } from '../../utils/cn'

interface SourceDocumentPanelProps {
  filename: string
  /** The exact text sent to /api/analyze, kept with the analysis run. */
  text: string
  highlight: TextRange | null
  /** Extra classes for the panel, e.g. to fill a fixed-height workspace. */
  className?: string
  /** Extra header controls, placed before the fullscreen toggle. */
  actions?: ReactNode
  /** A note shown between the header and the text, e.g. why a quote is not marked. */
  notice?: ReactNode
}

/**
 * The analysed document. It is the very text this browser sent for analysis (not a file re-read from
 * disk), so the backend's quote positions refer to exactly what is displayed. Rendered as text,
 * never as HTML.
 */
export function SourceDocumentPanel({ filename, text, highlight, className, actions, notice }: SourceDocumentPanelProps) {
  const { ref, isFullscreen, isSupported, toggle } = useFullscreen<HTMLElement>()

  return (
    <Card
      as="section"
      ref={ref}
      aria-labelledby="source-document-title"
      className={cn(
        '@container flex min-w-0 flex-col overflow-hidden [&:fullscreen]:rounded-none [&:fullscreen]:border-0 [&:fullscreen]:[--spacing-preview:calc(100dvh-3rem)]',
        className,
      )}
    >
      <div className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-border px-5">
        <div className="flex min-w-0 items-center gap-2">
          <h2 id="source-document-title" className="shrink-0 text-sm font-semibold text-text">
            המסמך שנותח
          </h2>
          {text && (
            <span
              className="hidden shrink-0 items-center gap-1 rounded-md bg-success/10 px-1.5 py-0.5 text-xs font-medium whitespace-nowrap text-success @min-[22rem]:inline-flex"
              title="זה הטקסט המדויק שנשלח לניתוח; מיקומי הציטוטים מתייחסים אליו"
            >
              <ShieldCheck className="size-3.5" aria-hidden="true" />
              הטקסט שנשלח
            </span>
          )}
          <TruncatedText text={filename} className="text-sm text-muted" />
        </div>
        <div className="flex shrink-0 items-center gap-1 whitespace-nowrap">
          {isSupported && (
            <Button size="sm" variant="ghost" icon={isFullscreen ? Minimize2 : Maximize2} onClick={toggle} aria-keyshortcuts={isFullscreen ? 'Escape' : undefined}>
              {isFullscreen ? 'יציאה ממסך מלא' : 'מסך מלא'}
            </Button>
          )}
          {actions}
        </div>
      </div>
      {notice}
      {/* Grows to the panel's height when the panel has one; otherwise sized by --spacing-preview. */}
      <div className="min-h-0 flex-1">
        {text ? (
          <PreviewTextBlock text={text} variant="prose" label="תוכן המסמך שנותח" highlight={highlight} />
        ) : (
          <p className="px-5 py-8 text-center text-sm leading-6 text-muted">הניתוח נטען מקובץ תוצאה, שאינו כולל את טקסט המסמך.</p>
        )}
      </div>
    </Card>
  )
}
