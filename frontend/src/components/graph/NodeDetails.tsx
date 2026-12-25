import { CircleQuestionMark, TriangleAlert } from 'lucide-react'
import { NON_CONVERGED, SCORE_DECIMALS, SCORE_NOTE, SIDE_WARNINGS, STRENGTH_LEVEL_LABELS, UNCLEAR_REASON_LABELS } from '../../constants/graphConfig'
import type { EvidenceCheck, NodeRelations } from '../../types/graph'
import type { QbafIssue } from '../../types/qbaf'
import type { GraphNodeModel } from '../../utils/evaluatedSelectors'
import { ItemId, RootBadge, SideBadge } from '../review/ReviewBadges'
import { SourceQuote } from '../review/SourceQuote'
import { formatScore } from './formatScore'
import { GraphIssueList } from './GraphIssueList'
import { NonConvergedNotice } from './NonConvergedNotice'
import { RelatedArgumentList } from './RelatedArgumentList'
import { cn } from '../../utils/cn'

interface NodeDetailsProps {
  argument: GraphNodeModel
  evidence: EvidenceCheck
  issues: readonly QbafIssue[]
  relations: NodeRelations
  /** The backend's convergence flag for the whole calculation; false marks every score as unreliable. */
  converged: boolean
  nodesById: ReadonlyMap<string, GraphNodeModel>
  onSelectNode: (id: string) => void
  /** Brings the marked quote into view in the document panel; only for an exactly located quote. */
  onLocateQuote?: () => void
}

function Score({ label, value, hint, unreliable }: { label: string; value: string; hint?: string; unreliable?: boolean }) {
  return (
    <div className={cn('rounded-lg px-2.5 py-2', unreliable ? 'bg-warning/10 ring-1 ring-warning/30' : 'bg-surface-muted/70')} title={hint}>
      <dt className="text-[0.6875rem] text-muted">{label}</dt>
      <dd className={cn('mt-0.5 text-sm font-semibold', unreliable ? 'text-warning' : 'text-text')}>
        <bdi dir="ltr" className="tabular-nums">
          {value}
        </bdi>
        {unreliable && <span className="block text-[0.6875rem] font-medium">{NON_CONVERGED.scoreLabel}</span>}
      </dd>
    </div>
  )
}

/** Everything about one claim: text, side, the backend's scores, its quote, relations and warnings. */
export function NodeDetails({ argument, evidence, issues, relations, converged, nodesById, onSelectNode, onLocateQuote }: NodeDetailsProps) {
  const sideWarning = SIDE_WARNINGS[argument.side]
  const unclear = argument.unclearReasons.filter((reason) => reason !== 'quote_not_found' && reason !== 'quote_missing')
  const level = argument.strengthLevel ? (STRENGTH_LEVEL_LABELS[argument.strengthLevel] ?? argument.strengthLevel) : 'לא סופקה'
  const hasWarnings = Boolean(sideWarning) || unclear.length > 0 || issues.length > 0

  return (
    <article aria-labelledby="graph-node-details-title" className="space-y-4">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <h3 id="graph-node-details-title" className="text-sm font-semibold text-text">
            טענה <ItemId id={argument.id} />
          </h3>
          {argument.isRoot && <RootBadge />}
          <SideBadge side={argument.side} />
        </div>
        <p className="text-xs text-muted">
          {argument.speaker ? (
            <>
              דובר לפי החילוץ: <span className="text-text">{argument.speaker}</span>
            </>
          ) : (
            'הדובר לא צוין בחילוץ.'
          )}
        </p>
        <p className="text-sm leading-6 whitespace-pre-wrap text-text">{argument.claim}</p>
      </header>

      <section aria-label="ציונים" className="space-y-2">
        {!converged && <NonConvergedNotice />}
        <dl className="grid grid-cols-3 gap-2">
          <Score label="עוצמה סופית" value={formatScore(argument.finalScore, SCORE_DECIMALS.details)} hint={String(argument.finalScore)} unreliable={!converged} />
          <Score label="ציון בסיס" value={formatScore(argument.baseScore, SCORE_DECIMALS.details)} hint={String(argument.baseScore)} />
          <div className="rounded-lg bg-surface-muted/70 px-2.5 py-2">
            <dt className="text-[0.6875rem] text-muted">רמת עוצמה</dt>
            <dd className="mt-0.5 text-sm font-semibold text-text">{level}</dd>
          </div>
        </dl>
        <p className="mt-1.5 text-[0.6875rem] leading-4 text-muted">{SCORE_NOTE}</p>
      </section>

      <section aria-labelledby="graph-node-quote-title">
        <h4 id="graph-node-quote-title" className="text-xs font-semibold text-muted">
          הציטוט מהמסמך
        </h4>
        <SourceQuote
          quote={argument.evidence.quote_he}
          info={{ status: evidence.status, location: evidence.highlight.kind, onLocate: onLocateQuote }}
          showDisclaimer
        />
      </section>

      <div className="space-y-3">
        <RelatedArgumentList
          title="טענות התומכות בה"
          edges={relations.supporters}
          direction="incoming"
          nodesById={nodesById}
          onSelectNode={onSelectNode}
          emptyText="אין טענות התומכות בטענה זו."
        />
        <RelatedArgumentList
          title="טענות התוקפות אותה"
          edges={relations.attackers}
          direction="incoming"
          nodesById={nodesById}
          onSelectNode={onSelectNode}
          emptyText="אין טענות התוקפות טענה זו."
        />
        <RelatedArgumentList
          title="טענות שהיא משפיעה עליהן"
          edges={relations.influences}
          direction="outgoing"
          nodesById={nodesById}
          onSelectNode={onSelectNode}
          emptyText={argument.isRoot ? 'הטענה המרכזית אינה משפיעה על טענות אחרות.' : 'טענה זו אינה תומכת או תוקפת טענה אחרת.'}
        />
      </div>

      {hasWarnings && (
        <section aria-labelledby="graph-node-warnings-title" className="space-y-2 rounded-lg border border-warning/25 bg-warning/5 px-3 py-2.5">
          <h4 id="graph-node-warnings-title" className="flex items-center gap-1.5 text-xs font-semibold text-warning">
            <TriangleAlert className="size-3.5" aria-hidden="true" />
            הערות על הטענה
          </h4>
          {sideWarning && (
            <p className="flex items-start gap-2 text-xs leading-5 text-text">
              <CircleQuestionMark className="mt-0.5 size-3.5 shrink-0 text-warning" aria-hidden="true" />
              {sideWarning}
            </p>
          )}
          {unclear.map((reason) => (
            <p key={reason} className="flex items-start gap-2 text-xs leading-5 text-text">
              <TriangleAlert className="mt-0.5 size-3.5 shrink-0 text-warning" aria-hidden="true" />
              {UNCLEAR_REASON_LABELS[reason] ?? reason}
            </p>
          ))}
          <GraphIssueList issues={issues} label="הערות השרת על הטענה" />
        </section>
      )}
    </article>
  )
}
