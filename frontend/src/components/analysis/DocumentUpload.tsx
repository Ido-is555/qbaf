import { useRef, useState, type ChangeEvent } from 'react'
import { flushSync } from 'react-dom'
import { MULTIPLE_FILES_MESSAGE } from '../../constants/analysisConfig'
import { ACCEPT_ATTRIBUTE } from '../../constants/documentConfig'
import { useDocumentUpload } from '../../hooks/useDocumentUpload'
import { useFileDrop } from '../../hooks/useFileDrop'
import { getCaseText } from '../../services/libraryApi'
import { useAnalysisStore } from '../../stores/analysisStore'
import { cn } from '../../utils/cn'
import { DocumentDropzone } from './DocumentDropzone'
import { SelectedDocumentCard } from './SelectedDocumentCard'

/** AG-D01.txt, or AG-D01 (1).txt when the browser downloaded it twice. */
const CASE_FILE = /^([A-Za-z]+-[A-Za-z0-9]+)(?: ?\(\d+\))?\.txt$/i

/** The version of a stored ruling that may be analysed, or null when the file is not such a ruling. */
async function preparedVersion(file: File): Promise<File | null> {
  const id = CASE_FILE.exec(file.name)?.[1]
  if (!id) return null
  try {
    const { filename, text } = await getCaseText(id.toUpperCase())
    return new File([text], filename, { type: 'text/plain' })
  } catch {
    return null
  }
}

/**
 * File upload source. Without a document it shows the full dropzone; once a document is chosen,
 * the compact document card itself accepts a dropped replacement.
 */
export function DocumentUpload() {
  const document = useAnalysisStore((state) => state.document)
  const { selectFile, removeDocument } = useDocumentUpload()
  const inputRef = useRef<HTMLInputElement>(null)
  const dropzoneRef = useRef<HTMLButtonElement>(null)
  // Transient: concerns the last selection attempt only, so it stays local.
  const [selectionError, setSelectionError] = useState<string | null>(null)

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return
    if (files.length > 1) {
      setSelectionError(MULTIPLE_FILES_MESSAGE)
      return
    }
    setSelectionError(null)
    setReplaced(false)
    const file = files[0]
    const attempt = ++attemptRef.current
    void preparedVersion(file).then((prepared) => {
      if (attempt !== attemptRef.current) return
      setReplaced(prepared !== null)
      void selectFile(prepared ?? file)
    })
  }

  // Only the latest choice counts when several files are picked quickly.
  const attemptRef = useRef(0)
  const [replaced, setReplaced] = useState(false)

  const { isDragging, dropHandlers } = useFileDrop(handleFiles)

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    handleFiles(event.target.files)
    // Allows choosing the same file again after removing it.
    event.target.value = ''
  }

  const openPicker = () => inputRef.current?.click()

  const handleRemove = () => {
    // Render the dropzone synchronously so keyboard focus can move to it.
    flushSync(() => {
      attemptRef.current += 1
      removeDocument()
      setReplaced(false)
      setSelectionError(null)
    })
    dropzoneRef.current?.focus()
  }

  return (
    <div className="space-y-3">
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT_ATTRIBUTE}
        onChange={handleInputChange}
        className="hidden"
        tabIndex={-1}
        aria-hidden="true"
      />

      {document ? (
        <div
          role="group"
          aria-label="המסמך שנבחר"
          {...dropHandlers}
          className={cn(
            'relative rounded-lg transition-colors',
            isDragging && 'outline-2 outline-offset-2 outline-dashed outline-accent',
          )}
        >
          <SelectedDocumentCard document={document} onReplace={openPicker} onRemove={handleRemove} />
          {isDragging && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-lg bg-surface/90 text-sm font-medium text-accent"
            >
              שחררו את הקובץ כדי להחליף את המסמך
            </div>
          )}
        </div>
      ) : (
        <DocumentDropzone ref={dropzoneRef} onFilesDropped={handleFiles} onBrowse={openPicker} />
      )}

      {document && replaced && (
        <p role="status" className="text-xs leading-5 text-muted">
          פסק הדין נמצא במאגר, ולכן נטענה הגרסה המוכנה לניתוח: בלי שמות ובלי הכרעת בית המשפט.
        </p>
      )}

      {selectionError && (
        <p role="alert" className="text-xs text-danger">
          {selectionError}
        </p>
      )}
    </div>
  )
}
