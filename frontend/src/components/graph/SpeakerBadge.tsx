import { SIDE_DISPLAY } from '../../constants/reviewConfig'
import type { QbafNode } from '../../types/qbaf'
import { cn } from '../../utils/cn'

/** Who raised a claim, in the extractor's wording when supplied, coloured by side. */
export function SpeakerBadge({ claim }: { claim: QbafNode }) {
  const display = SIDE_DISPLAY[claim.side] ?? SIDE_DISPLAY.unknown
  return (
    <span className={cn('inline-flex min-w-0 items-center gap-1.5 rounded-md border px-1.5 py-0.5 text-xs font-medium whitespace-nowrap', display.badge)}>
      <span className={cn('size-2 shrink-0 rounded-full', display.dot)} aria-hidden="true" />
      <span className="truncate">{claim.speaker_he || display.label}</span>
    </span>
  )
}
