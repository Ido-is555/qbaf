import { SCORE_DECIMALS } from '../../constants/graphConfig'
import type { GraphEdgeModel, GraphNodeModel } from '../../utils/evaluatedSelectors'
import { ItemId, RelationTypeBadge } from '../review/ReviewBadges'
import { formatScore } from './formatScore'

interface RelatedArgumentListProps {
  title: string
  edges: readonly GraphEdgeModel[]
  /** `incoming`: list the claims the edges come from; `outgoing`: the claims they point to. */
  direction: 'incoming' | 'outgoing'
  nodesById: ReadonlyMap<string, GraphNodeModel>
  onSelectNode: (id: string) => void
  emptyText: string
}

/** Claims related to the selected one; choosing one moves the selection to it. */
export function RelatedArgumentList({ title, edges, direction, nodesById, onSelectNode, emptyText }: RelatedArgumentListProps) {
  return (
    <section>
      <h4 className="mb-1.5 text-xs font-semibold text-muted">
        {title} <span className="font-normal">({edges.length})</span>
      </h4>
      {edges.length === 0 ? (
        <p className="text-xs text-muted">{emptyText}</p>
      ) : (
        <ul className="space-y-1.5">
          {edges.map((edge) => {
            const otherId = direction === 'incoming' ? edge.source : edge.target
            const other = nodesById.get(otherId)
            return (
              <li key={edge.id}>
                <button
                  type="button"
                  onClick={() => onSelectNode(otherId)}
                  className="w-full rounded-lg border border-border bg-surface px-2.5 py-2 text-start transition-colors hover:border-accent/40 hover:bg-accent/5 focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <span className="flex items-center gap-1.5">
                    <ItemId id={otherId} />
                    {direction === 'outgoing' && <RelationTypeBadge type={edge.type} />}
                    {other && (
                      <span className="ms-auto text-xs text-muted">
                        עוצמה{' '}
                        <bdi dir="ltr" className="font-semibold text-text tabular-nums">
                          {formatScore(other.finalScore, SCORE_DECIMALS.card)}
                        </bdi>
                      </span>
                    )}
                  </span>
                  <span className="mt-1 line-clamp-2 block text-xs leading-5 text-text">{other?.claim ?? 'הטענה אינה בגרף'}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
