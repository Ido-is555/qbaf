import { File, FileBraces, FileText, RefreshCw, X, type LucideIcon } from 'lucide-react'
import { DOCUMENT_FORMATS } from '../../constants/documentConfig'
import type { DocumentFormat, SelectedDocument } from '../../types/document'
import { getFileExtension } from '../../utils/documentValidation'
import { formatFileSize } from '../../utils/formatFileSize'
import { Button } from '../common/Button'
import { TruncatedText } from '../common/TruncatedText'
import { DocumentStatusBadge } from './DocumentStatusBadge'

const FORMAT_ICONS: Record<DocumentFormat, LucideIcon> = {
  pdf: FileText,
  txt: FileText,
  json: FileBraces,
}

interface SelectedDocumentCardProps {
  document: SelectedDocument
  onReplace: () => void
  onRemove: () => void
}

/** File facts as the browser reports them; no case metadata is inferred. */
export function SelectedDocumentCard({ document, onReplace, onRemove }: SelectedDocumentCardProps) {
  const { file, format, status, error } = document
  const Icon = format ? FORMAT_ICONS[format] : File
  const typeLabel = format
    ? DOCUMENT_FORMATS[format].label
    : getFileExtension(file.name).slice(1).toUpperCase() || 'לא ידוע'

  return (
    <div className="rounded-lg border border-border p-3">
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-muted">
          <Icon className="size-4.5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <TruncatedText text={file.name} className="text-sm font-semibold text-text" />
          <p className="mt-0.5 text-xs text-muted">
            <span className="sr-only">סוג: </span>
            {typeLabel}
            <span aria-hidden="true"> · </span>
            <span className="sr-only">גודל: </span>
            <span dir="ltr">{formatFileSize(file.size)}</span>
          </p>
        </div>
        <div aria-live="polite">
          <span className="sr-only">סטטוס בדיקה: </span>
          <DocumentStatusBadge status={status} />
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-2.5 rounded-md bg-danger/5 px-2.5 py-2 text-xs leading-5 text-danger">
          {error.message}
        </p>
      )}

      <div className="mt-3 flex gap-2">
        <Button size="sm" variant="secondary" icon={RefreshCw} onClick={onReplace}>
          החלפת קובץ
        </Button>
        <Button size="sm" variant="ghost" icon={X} onClick={onRemove}>
          הסרה
        </Button>
      </div>
    </div>
  )
}
