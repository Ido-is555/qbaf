import { Link2 } from 'lucide-react'
import type { ReviewEdge } from '../../types/review'
import { ItemId } from './ReviewBadges'

interface ClaimDependentsProps {
  relations: ReviewEdge[]
  /** Why the list is shown, e.g. "הטענה נדחתה". */
  intro: string
}

/** Relations that involve a claim: listed, never changed or deleted silently. */
export function ClaimDependents({ relations, intro }: ClaimDependentsProps) {
  if (relations.length === 0) return null
  return (
    <div className="mt-2 rounded-lg border border-warning/25 bg-warning/5 px-3 py-2 text-xs leading-5 text-text">
      <p className="flex items-center gap-1.5 font-medium text-warning">
        <Link2 className="size-3.5 shrink-0" aria-hidden="true" />
        {intro}
      </p>
      <p className="mt-1">
        קשרים:{' '}
        {relations.map((edge, index) => (
          <span key={`${edge.id}-${index}`}>
            {index > 0 && ', '}
            <ItemId id={`${edge.source}→${edge.target}`} />
          </span>
        ))}
      </p>
    </div>
  )
}
