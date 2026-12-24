import { FileQuestionMark, FileSearch, FileX, ShieldCheck, type LucideIcon } from 'lucide-react'
import type { DocumentMatch } from '../../hooks/useSourceDocumentMatch'
import type { SourceDocumentIdentity } from '../../types/argumentation'
import type { SelectedDocument } from '../../types/document'
import type { TextRange } from '../../utils/sourceReference'
import { DocumentPreview } from '../analysis/DocumentPreview'
import { Card } from '../common/Card'
import { EmptyState } from '../common/EmptyState'
import { TruncatedText } from '../common/TruncatedText'

interface SourceDocumentPanelProps {
  identity: SourceDocumentIdentity
  localDocument: SelectedDocument | null
  match: DocumentMatch
  highlight: TextRange | null
}

const UNAVAILABLE: Record<Exclude<DocumentMatch, 'matched'>, { icon: LucideIcon; title: string; description: string }> = {
  'no-local-document': {
    icon: FileQuestionMark,
    title: 'המסמך המקורי אינו זמין לתצוגה',
    description: 'המסמך שנותח אינו טעון בדפדפן זה. ניתן להיעזר בציטוטים ובהפניות למיקום שמופיעים בכל פריט.',
  },
  unverifiable: {
    icon: FileQuestionMark,
    title: 'לא ניתן לוודא שזה המסמך שנותח',
    description:
      'השרת לא סיפק טביעת אצבע (SHA-256) של המסמך שנשלח, ולכן הקובץ שנבחר במחשב זה אינו מוצג. שם קובץ זהה אינו הוכחה לזהות. ניתן להיעזר בציטוטים שבכל פריט.',
  },
  checking: {
    icon: FileSearch,
    title: 'בודק את זהות המסמך…',
    description: 'משווה את תוכן הקובץ שנבחר במחשב זה למסמך שנשלח לניתוח.',
  },
  mismatch: {
    icon: FileX,
    title: 'הקובץ שנבחר במחשב זה אינו המסמך שנותח',
    description: 'תוכן הקובץ שונה מהמסמך שנשלח לניתוח, ולכן הוא אינו מוצג. ניתן להיעזר בציטוטים שבכל פריט.',
  },
}

/**
 * The analysed document, shown only when the local file is verified to be the same document (by
 * content hash). Otherwise an explicit explanation; the quotes in each item remain the reference.
 */
export function SourceDocumentPanel({ identity, localDocument, match, highlight }: SourceDocumentPanelProps) {
  if (match === 'matched' && localDocument) {
    return (
      <DocumentPreview
        document={localDocument}
        title="המסמך המקורי"
        highlight={highlight}
        titleBadge={
          <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-success/10 px-1.5 py-0.5 text-xs font-medium whitespace-nowrap text-success">
            <ShieldCheck className="size-3.5" aria-hidden="true" />
            <span className="sr-only">זהות המסמך </span>אומתה
          </span>
        }
      />
    )
  }

  const { icon, title, description } = UNAVAILABLE[match === 'matched' ? 'no-local-document' : match]
  return (
    <Card as="section" aria-labelledby="document-preview-title" className="flex min-w-0 flex-col overflow-hidden">
      <div className="flex h-12 shrink-0 items-center gap-2 border-b border-border px-5">
        <h2 id="document-preview-title" className="shrink-0 text-sm font-semibold text-text">
          המסמך המקורי
        </h2>
        <TruncatedText text={identity.name} className="text-sm text-muted" />
      </div>
      <div className="flex h-preview items-center justify-center">
        <EmptyState icon={icon} title={title} description={description} />
      </div>
    </Card>
  )
}
