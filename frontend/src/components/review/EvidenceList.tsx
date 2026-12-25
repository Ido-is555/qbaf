import { filterEvidence } from '../../utils/reviewSelectors'
import { EvidenceCard } from './EvidenceCard'
import { ItemListFrame } from './ItemListFrame'
import { focusReviewItem } from './reviewDom'
import type { ReviewListProps } from './reviewListTypes'

/** The quotes of all claims: a view of each claim's nested evidence. */
export function EvidenceList({ session, filters, editing, onEditingChange, onClearFilters, getQuote }: ReviewListProps) {
  const shown = filterEvidence(session, filters)

  return (
    <ItemListFrame
      total={session.items.claim.length}
      shown={shown.length}
      emptyMessage="אין טענות, ולכן אין ראיות להצגה."
      onClearFilters={onClearFilters}
      newItemEditor={null}
    >
      {shown.map((claim, index) => (
        <li key={`${claim.id}-${index}`}>
          <EvidenceCard
            claim={claim}
            isRoot={claim.id === session.rootId}
            quote={getQuote(claim)}
            isEditing={editing?.tab === 'evidence' && editing.id === claim.id}
            onEdit={() => onEditingChange({ tab: 'evidence', id: claim.id })}
            onCloseEditor={() => {
              onEditingChange(null)
              focusReviewItem('evidence', claim.id)
            }}
          />
        </li>
      ))}
    </ItemListFrame>
  )
}
