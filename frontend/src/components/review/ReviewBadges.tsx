import { CircleQuestionMark, PencilLine, Target } from 'lucide-react'
import {
  MODIFIED_LABEL,
  ORIGIN_LABEL,
  QUOTE_STATUS_DISPLAY,
  RELATION_TYPE_DISPLAY,
  REVIEW_STATUS_DISPLAY,
  ROOT_LABEL,
  SIDE_DISPLAY,
} from '../../constants/reviewConfig'
import type { EdgeType, Side } from '../../types/qbaf'
import type { ItemOrigin, ReviewStatus } from '../../types/review'
import { cn } from '../../utils/cn'
import type { EvidenceStatus } from '../../utils/reviewSelectors'
import { StatusBadge } from '../common/StatusBadge'

export function ReviewStatusBadge({ status }: { status: ReviewStatus }) {
  return <StatusBadge {...REVIEW_STATUS_DISPLAY[status]} />
}

export function QuoteStatusBadge({ status }: { status: EvidenceStatus }) {
  return <StatusBadge {...QUOTE_STATUS_DISPLAY[status]} />
}

/** The side that raised a claim. `unknown` is shown as such, never mapped to a party. */
export function SideBadge({ side }: { side: Side }) {
  const display = SIDE_DISPLAY[side] ?? SIDE_DISPLAY.unknown
  return (
    <span className={cn('inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap', display.badge)}>
      {side === 'unknown' ? (
        <CircleQuestionMark className="size-3.5" aria-hidden="true" />
      ) : (
        <span className={cn('size-2 rounded-full', display.dot)} aria-hidden="true" />
      )}
      <span className="sr-only">צד: </span>
      {display.label}
    </span>
  )
}

/** Marks the root claim (qbaf.root_id): the claim the whole graph is about. */
export function RootBadge() {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-primary px-2 py-0.5 text-xs font-semibold whitespace-nowrap text-white">
      <Target className="size-3.5" aria-hidden="true" />
      {ROOT_LABEL}
    </span>
  )
}

export function RelationTypeBadge({ type }: { type: EdgeType }) {
  const display = RELATION_TYPE_DISPLAY[type]
  if (!display) {
    return <span className="inline-flex shrink-0 items-center rounded-md border border-danger/30 bg-danger/5 px-2 py-0.5 text-xs font-medium text-danger">סוג קשר לא תקין</span>
  }
  const { label, icon: Icon, badge } = display
  return (
    <span className={cn('inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold whitespace-nowrap', badge)}>
      <Icon className="size-3.5" aria-hidden="true" />
      {label}
    </span>
  )
}

/** Origin and, for received items, whether the reviewer changed them. */
export function OriginBadges({ origin, modified }: { origin: ItemOrigin; modified: boolean }) {
  return (
    <>
      <span className="text-xs whitespace-nowrap text-muted">{ORIGIN_LABEL[origin]}</span>
      {modified && (
        <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-accent/10 px-1.5 py-0.5 text-xs font-medium text-accent">
          <PencilLine className="size-3" aria-hidden="true" />
          {MODIFIED_LABEL}
        </span>
      )}
    </>
  )
}

/** An item identifier: Latin/numeric IDs always read left to right inside Hebrew text. */
export function ItemId({ id }: { id: string }) {
  return (
    <bdi dir="ltr" className="font-mono text-[0.6875rem] text-muted">
      {id}
    </bdi>
  )
}
