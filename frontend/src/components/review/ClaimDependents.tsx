import { Link2 } from 'lucide-react'
import type { ClaimDependents as Dependents } from '../../utils/reviewSelectors'
import { ItemId } from './ReviewBadges'

interface ClaimDependentsProps {
  dependents: Dependents
  /** Why the list is shown, e.g. "הטענה נדחתה". */
  intro: string
}

/** Evidence and relations that refer to a claim: never changed or deleted silently. */
export function ClaimDependents({ dependents, intro }: ClaimDependentsProps) {
  const { evidence, relations } = dependents
  if (evidence.length === 0 && relations.length === 0) return null

  return (
    <div className="mt-2 rounded-lg border border-warning/25 bg-warning/5 px-3 py-2 text-xs leading-5 text-text">
      <p className="flex items-center gap-1.5 font-medium text-warning">
        <Link2 className="size-3.5 shrink-0" aria-hidden="true" />
        {intro}
      </p>
      {evidence.length > 0 && (
        <p className="mt-1">
          ראיות משויכות:{' '}
          {evidence.map((item, index) => (
            <span key={`${item.id}-${index}`}>
              {index > 0 && ', '}
              <ItemId id={item.id} />
            </span>
          ))}
        </p>
      )}
      {relations.length > 0 && (
        <p className="mt-0.5">
          קשרים:{' '}
          {relations.map((item, index) => (
            <span key={`${item.id}-${index}`}>
              {index > 0 && ', '}
              <ItemId id={item.id} />
            </span>
          ))}
        </p>
      )}
    </div>
  )
}
