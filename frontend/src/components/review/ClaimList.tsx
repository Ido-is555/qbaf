import { useReviewStore } from '../../stores/reviewStore'
import { findOriginalNode, isModified } from '../../utils/reviewChanges'
import { filterClaims, getClaimRelations } from '../../utils/reviewSelectors'
import { ClaimCard } from './ClaimCard'
import { ClaimEditor } from './ClaimEditor'
import { ItemListFrame } from './ItemListFrame'
import { focusReviewItem } from './reviewDom'
import type { ReviewListProps } from './reviewListTypes'

export function ClaimList({ session, filters, editing, onEditingChange, onRemoveRequest, onClearFilters, getQuote }: ReviewListProps) {
  const addItem = useReviewStore((state) => state.addItem)
  const claims = session.items.claim
  // The root claim first, then the response's order.
  const shown = filterClaims(claims, filters).sort((a, b) => Number(b.id === session.rootId) - Number(a.id === session.rootId))
  const isAdding = editing?.tab === 'claim' && editing.id === null

  return (
    <ItemListFrame
      total={claims.length}
      shown={shown.length}
      emptyMessage="אין טענות בתשובת השרת."
      onClearFilters={onClearFilters}
      newItemEditor={
        isAdding && (
          <ClaimEditor
            onSave={(fields) => {
              const id = addItem('claim', fields)
              onEditingChange(null)
              onClearFilters()
              if (id) focusReviewItem('claim', id)
            }}
            onCancel={() => onEditingChange(null)}
          />
        )
      }
    >
      {shown.map((claim, index) => (
        <li key={`${claim.id}-${index}`}>
          <ClaimCard
            claim={claim}
            isRoot={claim.id === session.rootId}
            speaker={findOriginalNode(session, claim)?.speaker_he}
            modified={isModified(session, 'claim', claim)}
            relations={getClaimRelations(session.items, claim.id)}
            quote={getQuote(claim)}
            isEditing={editing?.tab === 'claim' && editing.id === claim.id}
            onEdit={() => onEditingChange({ tab: 'claim', id: claim.id })}
            onCloseEditor={() => {
              onEditingChange(null)
              focusReviewItem('claim', claim.id)
            }}
            onRemove={() => onRemoveRequest('claim', claim.id)}
          />
        </li>
      ))}
    </ItemListFrame>
  )
}
