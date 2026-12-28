import { Check } from 'lucide-react'
import type { FormEvent, KeyboardEvent, ReactNode } from 'react'
import { Button } from '../common/Button'

interface EditorFrameProps {
  title: string
  children: ReactNode
  saveLabel?: string
  onSubmit: () => void
  onCancel: () => void
  /** Shown above the buttons, e.g. "editing an approved item returns it to review". */
  note?: string
}

/** Inline form frame shared by the claim, evidence and relation editors. Escape cancels. */
export function EditorFrame({ title, children, saveLabel = 'שמירה', onSubmit, onCancel, note }: EditorFrameProps) {
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    onSubmit()
  }
  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.stopPropagation()
      onCancel()
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      onKeyDown={handleKeyDown}
      aria-label={title}
      noValidate
      className="rounded-lg border border-accent/40 bg-accent/[0.03] px-3 py-3"
    >
      <h3 className="mb-2 text-sm font-semibold text-text">{title}</h3>
      <div className="space-y-3">{children}</div>
      {note && <p className="mt-3 text-xs text-muted">{note}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button type="submit" size="sm" icon={Check}>
          {saveLabel}
        </Button>
        <Button size="sm" variant="secondary" onClick={onCancel}>
          ביטול
        </Button>
      </div>
    </form>
  )
}
