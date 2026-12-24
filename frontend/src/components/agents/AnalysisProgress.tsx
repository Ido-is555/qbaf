import type { OverallProgress } from '../../types/execution'
import { ProgressBar } from '../common/ProgressBar'

interface AnalysisProgressProps {
  progress: OverallProgress
  /** The analysis completed successfully: the bar turns green. */
  completed?: boolean
}

const percentFormat = new Intl.NumberFormat('he-IL', { style: 'percent', maximumFractionDigits: 0 })

/** Overall progress as reported by the backend. Unknown progress shows no bar and no percentage. */
export function AnalysisProgress({ progress, completed = false }: AnalysisProgressProps) {
  if (progress.kind === 'unknown') {
    return <p className="text-sm text-muted">ההתקדמות הכוללת לא דווחה על ידי השרת.</p>
  }

  const value = progress.kind === 'complete' ? 1 : progress.value
  return (
    <div className="flex items-center gap-3">
      <ProgressBar value={value} label="התקדמות הניתוח" tone={completed ? 'success' : 'info'} />
      <span className="w-10 shrink-0 text-end text-sm font-semibold text-text" dir="ltr">
        {percentFormat.format(value)}
      </span>
    </div>
  )
}
