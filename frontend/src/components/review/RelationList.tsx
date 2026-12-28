import { useReviewStore } from '../../stores/reviewStore'
import { isModified, type RelationFields } from '../../utils/reviewChanges'
import { filterRelations, isDetached, rejectedClaimIds } from '../../utils/reviewSelectors'
import { ItemListFrame } from './ItemListFrame'
import { RelationCard } from './RelationCard'
import { RelationEditor, type PairConflict } from './RelationEditor'
import { focusReviewItem } from './reviewDom'
import type { ReviewListProps } from './reviewListTypes'

export function RelationList({ session, filters, editing, onEditingChange, onRemoveRequest, onClearFilters }: ReviewListProps) {
  const addItem = useReviewStore((state) => state.addItem)
  const { relation: relations, claim: claims } = session.items
  const claimText = new Map(claims.map((claim) => [claim.id, claim.claim_he]))
  const shown = filterRelations(relations, filters, claimText)
  const rejected = rejectedClaimIds(session.items)
  const isAdding = editing?.tab === 'relation' && editing.id === null

  /** Another non-rejected relation between the same claims in the same direction. */
  const findPairConflict = (fields: RelationFields, exceptId?: string): PairConflict | null => {
    const other = relations.find(
      (edge) => edge.id !== exceptId && edge.reviewStatus !== 'rejected' && edge.source === fields.source && edge.target === fields.target,
    )
    return other ? { kind: other.type === fields.type ? 'duplicate' : 'conflict' } : null
  }

  return (
    <ItemListFrame
      total={relations.length}
      shown={shown.length}
      emptyMessage="אין קשרים בתשובת השרת. ניתן להוסיף קשר ידנית."
      onClearFilters={onClearFilters}
      newItemEditor={
        isAdding && (
          <RelationEditor
            claims={claims}
            rootId={session.rootId}
            findPairConflict={(fields) => findPairConflict(fields)}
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
            rootId={session.rootId}
            modified={isModified(session, 'relation', relation)}
            detached={isDetached(relation, rejected)}
            isEditing={editing?.tab === 'relation' && editing.id === relation.id}
            findPairConflict={findPairConflict}
            onEdit={() => onEditingChange({ tab: 'relation', id: relation.id })}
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
