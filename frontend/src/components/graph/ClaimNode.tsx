import { Handle, Position, type Node, type NodeProps } from '@xyflow/react'
import { CircleHelp } from 'lucide-react'
import { SIDE_ACCENT } from '../../constants/graphConfig'
import type { QbafNode } from '../../types/qbaf'
import { cn } from '../../utils/cn'
import { formatStrength } from '../../utils/graphFormat'
import { NODE_HEIGHT, NODE_WIDTH } from '../../utils/graphLayout'
import { RootBadge } from '../review/ReviewBadges'
import { SpeakerBadge } from './SpeakerBadge'

export type ClaimNodeType = Node<
  { claim: QbafNode; selected: boolean; dimmed: boolean; onSelect: (id: string) => void },
  'claim'
>

/** A claim on the map: who raised it, its wording and its computed strength. */
export function ClaimNode({ data }: NodeProps<ClaimNodeType>) {
  const { claim, selected, dimmed, onSelect } = data
  return (
    <>
      <Handle type="target" position={Position.Left} isConnectable={false} className="opacity-0" />
      <button
        type="button"
        dir="rtl"
        aria-pressed={selected}
        onClick={() => onSelect(claim.id)}
        style={{ width: NODE_WIDTH, height: NODE_HEIGHT }}
        className={cn(
          'flex flex-col rounded-lg border border-s-4 bg-surface px-3 py-2 text-start shadow-card transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
          SIDE_ACCENT[claim.side] ?? SIDE_ACCENT.unknown,
          claim.is_root ? 'border-y-2 border-e-2 border-y-primary border-e-primary' : 'border-y-border border-e-border',
          selected && 'ring-2 ring-accent ring-offset-2',
          dimmed && 'opacity-55',
        )}
      >
        <span className="flex w-full items-center justify-between gap-2">
          {claim.is_root ? (
            <RootBadge />
          ) : (
            <SpeakerBadge claim={claim} />
          )}
          <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-text tabular-nums">
            {claim.unclear_reasons.length > 0 && <CircleHelp className="size-4 text-uncertain" aria-label="לא חד־משמעית" />}
            <span className="sr-only">עוצמה </span>
            {formatStrength(claim.final_score)}
          </span>
        </span>
        <span className="mt-1.5 line-clamp-3 text-[0.8125rem] leading-5 text-text">{claim.claim_he}</span>
        <span className="mt-auto block h-1 w-full overflow-hidden rounded-full bg-surface-muted" aria-hidden="true">
          <span className="block h-full rounded-full bg-primary-soft" style={{ width: `${claim.final_score * 100}%` }} />
        </span>
      </button>
      <Handle type="source" position={Position.Right} isConnectable={false} className="opacity-0" />
    </>
  )
}
