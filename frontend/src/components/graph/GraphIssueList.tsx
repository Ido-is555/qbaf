import { CircleAlert, TriangleAlert } from 'lucide-react'
import type { QbafIssue } from '../../types/qbaf'
import { cn } from '../../utils/cn'

interface GraphIssueListProps {
  issues: readonly QbafIssue[]
  /** Called with a claim id named by an issue; omitted where the claim is already selected. */
  onSelectNode?: (id: string) => void
  label: string
}

const SEVERITY = {
  error: { label: 'שגיאה', icon: CircleAlert, text: 'text-danger' },
  warning: { label: 'אזהרה', icon: TriangleAlert, text: 'text-warning' },
} as const

/** Notes the backend reported about the graph, in its own Hebrew wording. */
export function GraphIssueList({ issues, onSelectNode, label }: GraphIssueListProps) {
  if (issues.length === 0) return null
  return (
    <ul className="space-y-2" aria-label={label}>
      {issues.map((issue, index) => {
        const severity = SEVERITY[issue.severity] ?? SEVERITY.warning
        const Icon = severity.icon
        return (
          <li key={`${issue.code}-${index}`} className="flex items-start gap-2 text-xs leading-5">
            <Icon className={cn('mt-0.5 size-3.5 shrink-0', severity.text)} aria-hidden="true" />
            <div className="min-w-0">
              <span className={cn('font-semibold', severity.text)}>{severity.label}: </span>
              <span className="text-text">{issue.message_he || issue.code}</span>
              {onSelectNode && issue.node_ids.length > 0 && (
                <span className="ms-1 inline-flex flex-wrap gap-1 align-middle">
                  {issue.node_ids.map((id) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onSelectNode(id)}
                      className="rounded bg-surface-muted px-1.5 font-mono text-[0.6875rem] text-accent hover:bg-accent/10 focus-visible:outline-2 focus-visible:outline-accent"
                      aria-label={`בחירת טענה ${id}`}
                    >
                      <bdi dir="ltr">{id}</bdi>
                    </button>
                  ))}
                </span>
              )}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
