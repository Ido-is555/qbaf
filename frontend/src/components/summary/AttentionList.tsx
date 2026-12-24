import { CircleCheck, CircleHelp, CircleX, TriangleAlert } from 'lucide-react'
import { describeReasons } from '../../constants/graphConfig'
import type { AnalysisSummary, QbafIssue, QbafNode } from '../../types/qbaf'
import { cn } from '../../utils/cn'
import { Card } from '../common/Card'
import { SectionHeader } from '../common/SectionHeader'
import { ClaimLink } from './ClaimLink'

/** What a person should look at again: claims that are not clear-cut, and findings about the graph. */
export function AttentionList({ summary, claims }: { summary: Readonly<AnalysisSummary>; claims: ReadonlyMap<string, QbafNode> }) {
  const disconnected = summary.issues.filter((issue) => issue.code === 'disconnected').length
  const issues = summary.issues.filter((issue) => issue.code !== 'disconnected')
  const isEmpty = summary.unclear.length === 0 && summary.issues.length === 0

  return (
    <Card as="section" aria-labelledby="attention-title" className="p-5">
      <SectionHeader id="attention-title" title="דורש בדיקה" description="טענות לא חד־משמעיות ונקודות שהמנוע מצא בגרף." />
      {isEmpty && (
        <p className="flex items-center gap-2 text-sm text-text">
          <CircleCheck className="size-4 text-success" aria-hidden="true" />
          לא נמצאו נקודות לבדיקה.
        </p>
      )}
      <ul className="space-y-3">
        {summary.unclear.map(({ node_id, reasons }) => {
          const claim = claims.get(node_id)
          if (!claim) return null
          return (
            <li key={node_id} className="flex items-start gap-2">
              <CircleHelp className="mt-1 size-4 shrink-0 text-uncertain" aria-hidden="true" />
              <div className="min-w-0">
                <ClaimLink claim={claim} />
                <p className="text-xs leading-5 text-muted">
                  {claim.is_root && 'הטענה המרכזית. '}
                  {describeReasons(reasons)}
                </p>
              </div>
            </li>
          )
        })}
        {issues.map((issue, index) => (
          <IssueItem key={`${issue.code}-${index}`} issue={issue} claims={claims} />
        ))}
        {disconnected > 0 && (
          <li className="flex items-start gap-2 text-sm leading-6 text-text">
            <TriangleAlert className="mt-1 size-4 shrink-0 text-warning" aria-hidden="true" />
            {disconnected === 1 ? 'טענה אחת אינה מחוברת' : `${disconnected} טענות אינן מחוברות`} לטענה המרכזית.
          </li>
        )}
      </ul>
    </Card>
  )
}

function IssueItem({ issue, claims }: { issue: QbafIssue; claims: ReadonlyMap<string, QbafNode> }) {
  const isError = issue.severity === 'error'
  const Icon = isError ? CircleX : TriangleAlert
  const first = claims.get(issue.node_ids[0])
  return (
    <li className="flex items-start gap-2">
      <Icon className={cn('mt-1 size-4 shrink-0', isError ? 'text-danger' : 'text-warning')} aria-hidden="true" />
      <div className="min-w-0">
        <p dir="rtl" className="text-sm leading-6 text-text">{issue.message_he}</p>
        {first && <div className="text-xs"><ClaimLink claim={first} /></div>}
      </div>
    </li>
  )
}
