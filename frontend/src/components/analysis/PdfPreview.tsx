import { ExternalLink, FileText } from 'lucide-react'
import { useObjectUrlRef } from '../../hooks/useObjectUrlRef'
import { EmptyState } from '../common/EmptyState'

interface PdfPreviewProps {
  file: File
}

/** `navigator.pdfViewerEnabled` is false when the browser cannot display PDFs inline. */
const browserCanDisplayPdf = () => navigator.pdfViewerEnabled !== false

/** Uses the browser's built-in PDF viewer; no PDF library is bundled. */
export function PdfPreview({ file }: PdfPreviewProps) {
  const objectRef = useObjectUrlRef<HTMLObjectElement>(file, 'data')

  if (!browserCanDisplayPdf()) return <PdfFallback file={file} />

  return (
    <object
      ref={objectRef}
      type="application/pdf"
      aria-label={`תצוגה מקדימה של ${file.name}`}
      className="block h-preview w-full"
    >
      <PdfFallback file={file} />
    </object>
  )
}

function PdfFallback({ file }: PdfPreviewProps) {
  const linkRef = useObjectUrlRef<HTMLAnchorElement>(file, 'href')

  return (
    <EmptyState
      icon={FileText}
      title="הדפדפן אינו מציג קובצי PDF בתוך הדף"
      description="ניתן לפתוח את הקובץ בכרטיסייה חדשה כדי לעיין בו."
      action={
        <a
          ref={linkRef}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:text-accent-hover focus-visible:outline-2 focus-visible:outline-accent"
        >
          <ExternalLink className="size-4" aria-hidden="true" />
          פתיחה בכרטיסייה חדשה
        </a>
      }
    />
  )
}
