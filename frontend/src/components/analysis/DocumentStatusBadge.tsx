import { CircleCheck, CircleX, LoaderCircle, type LucideIcon } from 'lucide-react'
import type { DocumentStatus } from '../../types/document'
import { cn } from '../../utils/cn'

const STATUS_DISPLAY: Record<DocumentStatus, { label: string; icon: LucideIcon; className: string }> = {
  validating: { label: 'בבדיקה', icon: LoaderCircle, className: 'bg-surface-muted text-muted' },
  valid: { label: 'תקין', icon: CircleCheck, className: 'bg-success/10 text-success' },
  invalid: { label: 'לא תקין', icon: CircleX, className: 'bg-danger/10 text-danger' },
}

interface DocumentStatusBadgeProps {
  status: DocumentStatus
}

export function DocumentStatusBadge({ status }: DocumentStatusBadgeProps) {
  const { label, icon: Icon, className } = STATUS_DISPLAY[status]

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium',
        className,
      )}
    >
      <Icon
        className={cn('size-3.5', status === 'validating' && 'animate-spin motion-reduce:animate-none')}
        aria-hidden="true"
      />
      {label}
    </span>
  )
}
