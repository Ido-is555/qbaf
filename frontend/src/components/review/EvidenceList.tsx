import { useReviewStore } from '../../stores/reviewStore'
import { isModified } from '../../utils/reviewChanges'
import { filterEvidence } from '../../utils/reviewSelectors'
import { EvidenceCard } from './EvidenceCard'
import { EvidenceEditor } from './EvidenceEditor'
import { ItemListFrame } from './ItemListFrame'
import { focusReviewItem } from './reviewDom'
import type { ReviewListProps } from './reviewListTypes'

export function EvidenceList({ session, filters, editing, onEditingChange, onRemoveRequest, onClearFilters, getLocateHandler }: ReviewListProps) {
  const addItem = useReviewStore((state) => state.addItem)
  const { evidence, claim: claims } = session.items
  const shown = filterEvidence(evidence, filters)
  const isAdding = editing?.entityType === 'evidence' && editing.id === null

  return (
    <ItemListFrame
      total={evidence.length}
      shown={shown.length}
      emptyMessage="לא חולצו ראיות. ניתן להוסיף ראייה ידנית."
      onClearFilters={onClearFilters}
      newItemEditor={
        isAdding && (
          <EvidenceEditor
            claims={claims}
            onSave={(fields) => {
              const id = addItem('evidence', fields)
              onEditingChange(null)
              onClearFilters()
              if (id) focusReviewItem('evidence', id)
            }}
            onCancel={() => onEditingChange(null)}
          />
        )
      }
    >
      {shown.map((item, index) => (
        <li key={`${item.id}-${index}`}>
          <EvidenceCard
            evidence={item}
            claims={claims}
            modified={isModified(session, 'evidence', item)}
            isEditing={editing?.entityType === 'evidence' && editing.id === item.id}
            onEdit={() => onEditingChange({ entityType: 'evidence', id: item.id })}
            onCloseEditor={() => {
              onEditingChange(null)
              focusReviewItem('evidence', item.id)
            }}
            onRemove={() => onRemoveRequest('evidence', item.id)}
            onLocate={getLocateHandler(item.source)}
          />
        </li>
      ))}
    </ItemListFrame>
  )
}
