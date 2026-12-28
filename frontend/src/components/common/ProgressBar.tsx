import { cn } from '../../utils/cn'

interface ProgressBarProps {
  /** 0..1 */
  value: number
  /** Accessible name, e.g. "התקדמות הניתוח". */
  label: string
  size?: 'sm' | 'md'
  /** Fill colour: blue while in progress (default), green for a successfully completed run. */
  tone?: 'info' | 'success'
}

const percentFormat = new Intl.NumberFormat('he-IL', { style: 'percent', maximumFractionDigits: 0 })

/** Determinate progress bar. Callers show nothing (not 0%) when progress is unknown. */
export function ProgressBar({ value, label, size = 'md', tone = 'info' }: ProgressBarProps) {
  const clamped = Math.min(1, Math.max(0, value))
  const percent = Math.round(clamped * 100)

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      aria-valuetext={percentFormat.format(clamped)}
      className={cn('w-full overflow-hidden rounded-full bg-surface-muted', size === 'sm' ? 'h-1.5' : 'h-2')}
    >
      {/* Fills from the inline start, i.e. right to left in RTL. */}
      <div
        className={cn('h-full rounded-full transition-[width]', tone === 'success' ? 'bg-success' : 'bg-accent')}
        style={{ width: `${percent}%` }}
      />
    </div>
  )
}
