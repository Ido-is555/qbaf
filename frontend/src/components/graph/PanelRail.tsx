import type { LucideIcon } from 'lucide-react'
import { cn } from '../../utils/cn'
import { Card } from '../common/Card'

interface PanelRailProps {
  label: string
  icon: LucideIcon
  onExpand: () => void
  className?: string
}

/** From this workspace width the panels sit beside the graph, so the rail is drawn upright. */
const BESIDE = {
  card: '@min-[44rem]:w-11 @min-[44rem]:flex-col',
  button: '@min-[44rem]:flex-col @min-[44rem]:py-4',
  text: '@min-[44rem]:[writing-mode:vertical-rl]',
} as const

/** A collapsed side panel: one button that opens it again. Upright when beside the graph. */
export function PanelRail({ label, icon: Icon, onExpand, className }: PanelRailProps) {
  const beside = BESIDE
  return (
    <Card className={cn('flex overflow-hidden', beside.card, className)}>
      <button
        type="button"
        aria-expanded={false}
        onClick={onExpand}
        className={cn(
          'flex flex-1 items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold text-muted transition-colors hover:bg-surface-muted hover:text-text focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent',
          beside.button,
        )}
      >
        <Icon className="size-4 shrink-0" aria-hidden="true" />
        <span className={beside.text}>{label}</span>
      </button>
    </Card>
  )
}
