import { Eye, FileSearch, FileX, Maximize2, Minimize2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { DOCUMENT_FORMATS } from '../../constants/documentConfig'
import { useFullscreen } from '../../hooks/useFullscreen'
import type { SelectedDocument } from '../../types/document'
import type { TextRange } from '../../utils/sourceReference'
import { Button } from '../common/Button'
import { Card } from '../common/Card'
import { EmptyState } from '../common/EmptyState'
import { TruncatedText } from '../common/TruncatedText'
import { JsonPreview } from './JsonPreview'
import { PdfPreview } from './PdfPreview'
import { TextPreview } from './TextPreview'

interface DocumentPreviewProps {
  document: SelectedDocument | null
  /** Panel heading; defaults to the New Analysis wording. */
  title?: string
  /** A reliably located passage to mark in a text document. */
  highlight?: TextRange | null
  /** Extra content beside the heading, e.g. a verification badge. */
  titleBadge?: ReactNode
}

/**
 * Preview panel: header with fullscreen toggle, body delegated to a format-specific preview.
 * In fullscreen the panel overrides the preview-height token, so every preview fills the screen.
 */
export function DocumentPreview({ document, title = 'תצוגה מקדימה', highlight = null, titleBadge }: DocumentPreviewProps) {
  const { ref, isFullscreen, isSupported, toggle } = useFullscreen<HTMLElement>()
  const isPreviewable = document?.status === 'valid' && document.format !== null
  const formatLabel = isPreviewable && document.format ? DOCUMENT_FORMATS[document.format].label : null

  return (
    <Card
      as="section"
      ref={ref}
      aria-labelledby="document-preview-title"
      className="@container flex min-w-0 flex-col overflow-hidden [&:fullscreen]:rounded-none [&:fullscreen]:border-0 [&:fullscreen]:[--spacing-preview:calc(100dvh-3rem)]"
    >
      <div className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-border px-5">
        <div className="flex min-w-0 items-center gap-2">
          <h2 id="document-preview-title" className="shrink-0 text-sm font-semibold text-text">
            {title}
          </h2>
          {titleBadge}
          {isFullscreen && document && (
            <TruncatedText text={document.file.name} className="text-sm text-muted" />
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {formatLabel && (
            // Hidden in narrow panels, where the heading and fullscreen control need the room.
            <span className="hidden rounded-md bg-surface-muted px-2 py-0.5 text-xs font-medium text-muted @min-[24rem]:inline">
              {formatLabel}
            </span>
          )}
          {/* While fullscreen, the exit control must stay available whatever the document state. */}
          {isSupported && (isPreviewable || isFullscreen) && (
            <Button
              size="sm"
              variant="ghost"
              icon={isFullscreen ? Minimize2 : Maximize2}
              onClick={toggle}
              aria-keyshortcuts={isFullscreen ? 'Escape' : undefined}
            >
              {isFullscreen ? 'יציאה ממסך מלא' : 'מסך מלא'}
            </Button>
          )}
        </div>
      </div>
      <PreviewBody document={document} highlight={highlight} />
    </Card>
  )
}

/** Centers a state message within the full preview height. */
function PreviewState({ children }: { children: ReactNode }) {
  return <div className="flex h-preview items-center justify-center">{children}</div>
}

function PreviewBody({ document, highlight }: Pick<DocumentPreviewProps, 'document' | 'highlight'>) {
  if (!document) {
    return (
      <PreviewState>
        <EmptyState
          icon={Eye}
          title="לא נבחר מסמך"
          description="לאחר בחירת מסמך תקין, התוכן שלו יוצג כאן."
        />
      </PreviewState>
    )
  }

  if (document.status === 'validating') {
    return (
      <PreviewState>
        <EmptyState icon={FileSearch} title="המסמך נבדק" description="התצוגה המקדימה תוצג בסיום הבדיקה." />
      </PreviewState>
    )
  }

  if (document.status === 'invalid' || !document.content) {
    return (
      <PreviewState>
        <EmptyState
          icon={FileX}
          title="לא ניתן להציג את המסמך"
          description={document.error?.message ?? 'המסמך לא עבר את הבדיקה.'}
        />
      </PreviewState>
    )
  }

  switch (document.content.format) {
    case 'pdf':
      return <PdfPreview file={document.file} />
    case 'txt':
      return <TextPreview text={document.content.text} highlight={highlight} />
    case 'json':
      return <JsonPreview formatted={document.content.formatted} />
  }
}
