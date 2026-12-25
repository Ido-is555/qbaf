import type { ReactNode } from 'react'
import type { ReviewStatus, ReviewTab } from '../../types/review'
import { cn } from '../../utils/cn'
import { reviewItemDomId } from './reviewDom'

interface ReviewItemShellProps {
  tab: ReviewTab
  id: string
  status: ReviewStatus
  /** Accessible name of the item, e.g. "טענה a3". */
  label: string
  /** The root claim gets a stronger frame. */
  isRoot?: boolean
  /** Badges on the start side of the header row. */
  badges: ReactNode
  /** Status badge and similar on the end side. */
  aside: ReactNode
  children: ReactNode
  actions: ReactNode
}

/** Common frame of claim, evidence and relation cards. Focusable, so issues can jump to it. */
export function ReviewItemShell({ tab, id, status, label, isRoot = false, badges, aside, children, actions }: ReviewItemShellProps) {
  return (
    <article
      id={reviewItemDomId(tab, id)}
      tabIndex={-1}
      aria-label={label}
      className={cn(
        'scroll-mt-2 rounded-lg border px-3 py-2.5 focus:outline-2 focus:outline-offset-2 focus:outline-accent',
        status === 'rejected' ? 'border-border bg-surface-muted/60' : 'border-border/80 bg-surface',
        status === 'approved' && 'border-s-2 border-s-success/60',
        isRoot && 'border-primary/40 ring-1 ring-primary/15',
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">{badges}</div>
        <div className="flex shrink-0 items-center gap-2">{aside}</div>
      </div>
      <div className={cn('mt-2', status === 'rejected' && 'text-muted')}>{children}</div>
      {actions && <div className="mt-2 flex flex-wrap items-center gap-1 border-t border-border/70 pt-2">{actions}</div>}
    </article>
  )
}
