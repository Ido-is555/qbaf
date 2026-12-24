import { useReviewStore } from '../../stores/reviewStore'
import { isModified, type RelationFields } from '../../utils/reviewChanges'
import { filterRelations } from '../../utils/reviewSelectors'
import { ItemListFrame } from './ItemListFrame'
import { RelationCard } from './RelationCard'
import { RelationEditor } from './RelationEditor'
import { focusReviewItem } from './reviewDom'
import type { ReviewListProps } from './reviewListTypes'

export function RelationList({ session, filters, editing, onEditingChange, onRemoveRequest, onClearFilters }: ReviewListProps) {
  const addItem = useReviewStore((state) => state.addItem)
  const { relation: relations, claim: claims } = session.items
  const claimText = new Map(claims.map((claim) => [claim.id, claim.text]))
  const shown = filterRelations(relations, filters, claimText)
  const isAdding = editing?.entityType === 'relation' && editing.id === null

  /** Prevents accidental duplicates: same endpoints and type as another non-rejected relation. */
  const findDuplicate = (fields: RelationFields, exceptId?: string) =>
    relations.find(
      (relation) =>
        relation.id !== exceptId &&
        relation.reviewStatus !== 'rejected' &&
        relation.sourceClaimId === fields.sourceClaimId &&
        relation.targetClaimId === fields.targetClaimId &&
        relation.type === fields.type,
    )?.id ?? null

  return (
    <ItemListFrame
      total={relations.length}
      shown={shown.length}
      emptyMessage="לא חולצו קשרים בין טענות. ניתן להוסיף קשר ידנית."
      onClearFilters={onClearFilters}
      newItemEditor={
        isAdding && (
          <RelationEditor
            claims={claims}
            findDuplicate={(fields) => findDuplicate(fields)}
            onSave={(fields) => {
              const id = addItem('relation', fields)
              onEditingChange(null)
              onClearFilters()
              if (id) focusReviewItem('relation', id)
            }}
            onCancel={() => onEditingChange(null)}
          />
        )
      }
    >
      {shown.map((relation, index) => (
        <li key={`${relation.id}-${index}`}>
          <RelationCard
            relation={relation}
            claims={claims}
            modified={isModified(session, 'relation', relation)}
            isEditing={editing?.entityType === 'relation' && editing.id === relation.id}
            findDuplicate={findDuplicate}
            onEdit={() => onEditingChange({ entityType: 'relation', id: relation.id })}
            onCloseEditor={() => {
              onEditingChange(null)
              focusReviewItem('relation', relation.id)
            }}
            onRemove={() => onRemoveRequest('relation', relation.id)}
          />
        </li>
      ))}
    </ItemListFrame>
  )
}
