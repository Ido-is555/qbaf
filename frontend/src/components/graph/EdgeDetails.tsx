import { ArrowDown } from 'lucide-react'
import { SCORE_DECIMALS } from '../../constants/graphConfig'
import { RELATION_TYPE_DISPLAY } from '../../constants/reviewConfig'
import type { QbafIssue } from '../../types/qbaf'
import type { GraphEdgeModel, GraphNodeModel } from '../../utils/evaluatedSelectors'
import { cn } from '../../utils/cn'
import { ItemId, RelationTypeBadge, SideBadge } from '../review/ReviewBadges'
import { formatScore } from './formatScore'
import { GraphIssueList } from './GraphIssueList'

interface EdgeDetailsProps {
  edge: GraphEdgeModel
  issues: readonly QbafIssue[]
  nodesById: ReadonlyMap<string, GraphNodeModel>
  onSelectNode: (id: string) => void
}

const RELATION_SENTENCE: Record<string, string> = { support: 'תומכת בטענה', attack: 'תוקפת את טענה' }

function EndCard({ role, id, node, onSelect }: { role: string; id: string; node: GraphNodeModel | undefined; onSelect: () => void }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-start transition-colors hover:border-accent/40 hover:bg-accent/5 focus-visible:outline-2 focus-visible:outline-accent"
    >
      <span className="flex items-center gap-1.5 text-xs">
        <span className="font-semibold text-muted">{role}</span>
        <ItemId id={id} />
        {node && <SideBadge side={node.side} />}
        {node && (
          <span className="ms-auto text-muted">
            עוצמה{' '}
            <bdi dir="ltr" className="font-semibold text-text tabular-nums">
              {formatScore(node.finalScore, SCORE_DECIMALS.card)}
            </bdi>
          </span>
        )}
      </span>
      <span className="mt-1 line-clamp-3 block text-xs leading-5 text-text">{node?.claim ?? 'הטענה אינה בגרף'}</span>
    </button>
  )
}

/** A relation as the backend returned it: which claim influences which, and how. */
export function EdgeDetails({ edge, issues, nodesById, onSelectNode }: EdgeDetailsProps) {
  const display = RELATION_TYPE_DISPLAY[edge.type]

  return (
    <article aria-labelledby="graph-edge-details-title" className="space-y-4">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <h3 id="graph-edge-details-title" className="text-sm font-semibold text-text">
            קשר <ItemId id={edge.id} />
          </h3>
          <RelationTypeBadge type={edge.type} />
        </div>
        <p className="text-sm leading-6 text-text">
          טענה <ItemId id={edge.source} /> {RELATION_SENTENCE[edge.type] ?? 'קשורה לטענה'} <ItemId id={edge.target} />.
        </p>
        <p className="text-xs text-muted">
          כיוון: מ־<bdi dir="ltr">{edge.source}</bdi> (הטענה המשפיעה) אל <bdi dir="ltr">{edge.target}</bdi> (הטענה שמושפעת).
        </p>
      </header>

      <div className="space-y-1">
        <EndCard role="מקור" id={edge.source} node={nodesById.get(edge.source)} onSelect={() => onSelectNode(edge.source)} />
        <div className={cn('flex justify-center', display?.text)} aria-hidden="true">
          <ArrowDown className="size-4" />
        </div>
        <EndCard role="יעד" id={edge.target} node={nodesById.get(edge.target)} onSelect={() => onSelectNode(edge.target)} />
      </div>

      {issues.length > 0 && (
        <section aria-labelledby="graph-edge-warnings-title" className="space-y-2 rounded-lg border border-warning/25 bg-warning/5 px-3 py-2.5">
          <h4 id="graph-edge-warnings-title" className="text-xs font-semibold text-warning">
            הערות השרת על הקשר
          </h4>
          <GraphIssueList issues={issues} label="הערות השרת על הקשר" />
        </section>
      )}
    </article>
  )
}
