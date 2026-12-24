import type { LucideIcon } from 'lucide-react'
import { STATUS_TONE_BADGE, type StatusTone } from '../../constants/statusTones'
import { cn } from '../../utils/cn'

interface StatusBadgeProps {
  label: string
  icon: LucideIcon
  tone: StatusTone
  /** Spins the icon, for in-progress states. */
  spinning?: boolean
}

/** Compact status pill. Always shows a text label, so status never relies on color alone. */
export function StatusBadge({ label, icon: Icon, tone, spinning = false }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap',
        STATUS_TONE_BADGE[tone],
      )}
    >
      <Icon
        className={cn('size-3.5', spinning && 'animate-spin motion-reduce:animate-none')}
        aria-hidden="true"
      />
      {label}
    </span>
  )
}
