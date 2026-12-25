import { Trash, TriangleAlert } from 'lucide-react'
import { useCallback, type ReactNode } from 'react'
import { Button } from '../common/Button'

interface DeleteConfirmationDialogProps {
  title: string
  /** What will be removed and, for claims, what still depends on it. */
  children: ReactNode
  /** False when removal is blocked (e.g. dependents exist): only "close" is offered. */
  canConfirm: boolean
  confirmLabel?: string
  onConfirm: () => void
  onClose: () => void
}

/**
 * Modal confirmation built on the native <dialog>: focus is trapped, Escape closes it and focus
 * returns to the button that opened it. Rendered only while open.
 */
export function DeleteConfirmationDialog({
  title,
  children,
  canConfirm,
  confirmLabel = 'הסרה',
  onConfirm,
  onClose,
}: DeleteConfirmationDialogProps) {
  const openRef = useCallback((dialog: HTMLDialogElement | null) => {
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  return (
    <dialog
      ref={openRef}
      aria-labelledby="delete-dialog-title"
      onClose={onClose}
      className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-xl border border-border bg-surface p-0 text-text shadow-card backdrop:bg-primary/40"
    >
      <div className="p-5">
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-danger/10 text-danger">
            <TriangleAlert className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 id="delete-dialog-title" className="text-base font-semibold">
              {title}
            </h2>
            <div className="mt-1 text-sm leading-6 text-muted">{children}</div>
          </div>
        </div>
        <form method="dialog" className="mt-5 flex justify-end gap-2">
          <Button type="submit" variant="secondary" autoFocus>
            {canConfirm ? 'ביטול' : 'סגירה'}
          </Button>
          {canConfirm && (
            <Button type="button" icon={Trash} onClick={onConfirm}>
              {confirmLabel}
            </Button>
          )}
        </form>
      </div>
    </dialog>
  )
}
