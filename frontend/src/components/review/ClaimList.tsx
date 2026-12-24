import { useReviewStore } from '../../stores/reviewStore'
import { isModified } from '../../utils/reviewChanges'
import { filterClaims, getClaimDependents } from '../../utils/reviewSelectors'
import { ClaimCard } from './ClaimCard'
import { ClaimEditor } from './ClaimEditor'
import { ItemListFrame } from './ItemListFrame'
import { focusReviewItem } from './reviewDom'
import type { ReviewListProps } from './reviewListTypes'

export function ClaimList({ session, filters, editing, onEditingChange, onRemoveRequest, onClearFilters, getLocateHandler }: ReviewListProps) {
  const addItem = useReviewStore((state) => state.addItem)
  const claims = session.items.claim
  const shown = filterClaims(claims, filters)
  const isAdding = editing?.entityType === 'claim' && editing.id === null

  return (
    <ItemListFrame
      total={claims.length}
      shown={shown.length}
      emptyMessage="לא חולצו טענות. ניתן להוסיף טענה ידנית."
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
            modified={isModified(session, 'claim', claim)}
            dependents={getClaimDependents(session.items, claim.id)}
            isEditing={editing?.entityType === 'claim' && editing.id === claim.id}
            onEdit={() => onEditingChange({ entityType: 'claim', id: claim.id })}
            onCloseEditor={() => {
              onEditingChange(null)
              focusReviewItem('claim', claim.id)
            }}
            onRemove={() => onRemoveRequest('claim', claim.id)}
            onLocate={getLocateHandler(claim.source)}
          />
        </li>
      ))}
    </ItemListFrame>
  )
}
