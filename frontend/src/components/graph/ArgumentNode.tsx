import { Handle, Position, type NodeProps } from '@xyflow/react'
import { TriangleAlert } from 'lucide-react'
import { memo } from 'react'
import { NODE_SIDE_STYLE, NON_CONVERGED, SCORE_DECIMALS, SIDE_WARNINGS } from '../../constants/graphConfig'
import { SIDE_DISPLAY } from '../../constants/reviewConfig'
import { STATUS_TONE_TEXT } from '../../constants/statusTones'
import type { ArgumentFlowNode } from '../../types/graph'
import { cn } from '../../utils/cn'
import { ItemId, RootBadge, SideBadge } from '../review/ReviewBadges'
import { getEvidenceDisplay } from './evidenceDisplay'
import { formatScore } from './formatScore'
import { useNodeEmphasis } from './graphHighlightContext'

/** Hidden connection points: an edge leaves and enters a card at its top or bottom edge. */
const HANDLE_STYLE = { opacity: 0, pointerEvents: 'none' } as const

/** Unrelated cards fade only partly during a selection, so the rest of the graph stays readable. */
const EMPHASIS_CLASSES = {
  normal: '',
  selected: 'ring-3 ring-accent shadow-lg',
  related: 'shadow-md ring-2 ring-accent/35',
  dimmed: 'opacity-60 saturate-50',
} as const

/**
 * A claim on the canvas: id, side and speaker, the claim text (clamped; the details panel shows it
 * in full), the backend's final strength and the quote check. Visual only: nothing is computed here.
 */
export const ArgumentNode = memo(function ArgumentNode({ id, data }: NodeProps<ArgumentFlowNode>) {
  const { argument, evidence, issues, converged } = data
  const emphasis = useNodeEmphasis(id)
  const evidenceDisplay = getEvidenceDisplay(evidence)
  const EvidenceIcon = evidenceDisplay.icon
  const warningCount = issues.length + (SIDE_WARNINGS[argument.side] ? 1 : 0)
  const sideLabel = (SIDE_DISPLAY[argument.side] ?? SIDE_DISPLAY.unknown).label

  return (
    <div
      dir="rtl"
      data-argument-id={id}
      className={cn(
        'flex h-full w-full cursor-pointer flex-col gap-1.5 rounded-xl border border-s-[5px] px-3 py-2 text-start transition-[opacity,box-shadow,filter] duration-150',
        NODE_SIDE_STYLE[argument.side] ?? NODE_SIDE_STYLE.unknown,
        argument.isRoot ? 'border-y-2 border-e-2 border-primary shadow-md' : 'border-border/90 shadow-card',
        EMPHASIS_CLASSES[emphasis],
      )}
    >
      <Handle type="source" id="top" position={Position.Top} isConnectable={false} style={HANDLE_STYLE} />
      <Handle type="target" id="top" position={Position.Top} isConnectable={false} style={HANDLE_STYLE} />
      <Handle type="source" id="bottom" position={Position.Bottom} isConnectable={false} style={HANDLE_STYLE} />
      <Handle type="target" id="bottom" position={Position.Bottom} isConnectable={false} style={HANDLE_STYLE} />

      <div className="flex min-w-0 items-center gap-1.5">
        <ItemId id={argument.id} />
        {argument.isRoot && <RootBadge />}
        <SideBadge side={argument.side} />
        {warningCount > 0 && (
          <span className="ms-auto inline-flex shrink-0 items-center gap-0.5 text-xs font-semibold text-warning" title="יש הערות על הטענה; פירוט בחלונית הפרטים">
            <TriangleAlert className="size-3.5" aria-hidden="true" />
            <span className="sr-only">הערות: </span>
            {warningCount}
          </span>
        )}
      </div>

      <p className={cn('line-clamp-3 min-h-0 flex-1 leading-[1.35] text-text', argument.isRoot ? 'text-base font-semibold' : 'text-[0.9375rem]')}>
        {argument.claim}
      </p>

      <div className="flex items-center gap-2">
        <span className="min-w-0 flex-1 truncate text-xs text-muted" title={argument.speaker ?? sideLabel}>
          {argument.speaker ?? sideLabel}
        </span>
        <span className={cn('inline-flex shrink-0 items-center', STATUS_TONE_TEXT[evidenceDisplay.tone])} title={evidenceDisplay.label}>
          <EvidenceIcon className="size-4" aria-hidden="true" />
          <span className="sr-only">{evidenceDisplay.label}</span>
        </span>
        <span
          className={cn(
            'inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-xs',
            converged ? 'bg-surface text-text ring-1 ring-border' : 'bg-warning/10 text-warning ring-1 ring-warning/40',
          )}
          title={converged ? 'העוצמה הסופית שחישב השרת' : `העוצמה שהחזיר השרת מחישוב שלא התכנס; אינה אמינה`}
          data-score
        >
          {!converged && <TriangleAlert className="size-3.5" aria-hidden="true" />}
          <span className={converged ? 'text-muted' : undefined}>עוצמה</span>
          <bdi dir="ltr" className="text-sm font-bold tabular-nums">
            {formatScore(argument.finalScore, SCORE_DECIMALS.card)}
          </bdi>
          {!converged && <span className="sr-only">({NON_CONVERGED.scoreLabel})</span>}
        </span>
      </div>
    </div>
  )
})
