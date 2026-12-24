import { CloudUpload } from 'lucide-react'
import type { Ref } from 'react'
import { SUPPORTED_FORMATS_LABEL } from '../../constants/documentConfig'
import { useFileDrop } from '../../hooks/useFileDrop'
import { cn } from '../../utils/cn'

interface DocumentDropzoneProps {
  onFilesDropped: (files: FileList) => void
  onBrowse: () => void
  ref?: Ref<HTMLButtonElement>
}

/** Drop target and file-picker trigger. A native button, so Enter and Space open the picker. */
export function DocumentDropzone({ onFilesDropped, onBrowse, ref }: DocumentDropzoneProps) {
  const { isDragging, dropHandlers } = useFileDrop(onFilesDropped)

  return (
    <button
      ref={ref}
      type="button"
      onClick={onBrowse}
      {...dropHandlers}
      className={cn(
        'flex w-full flex-col items-center rounded-lg border border-dashed px-4 py-6 text-center transition-colors',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
        isDragging
          ? 'border-accent bg-accent/5'
          : 'border-border bg-background hover:border-accent/50 hover:bg-accent/5',
      )}
    >
      <CloudUpload
        className={cn('mb-2 size-6', isDragging ? 'text-accent' : 'text-muted')}
        aria-hidden="true"
      />
      <span className="text-sm font-medium text-text">
        {isDragging ? 'שחררו את הקובץ כאן' : 'גררו קובץ לכאן, או '}
        {!isDragging && <span className="text-accent">בחרו מהמחשב</span>}
      </span>
      <span className="mt-1 text-xs text-muted">{SUPPORTED_FORMATS_LABEL} · קובץ אחד</span>
    </button>
  )
}
