import { ArrowDown } from 'lucide-react'
import { RELATION_TYPE_DISPLAY } from '../../constants/reviewConfig'
import { useReviewStore } from '../../stores/reviewStore'
import type { ReviewedClaim, ReviewedRelation } from '../../types/review'
import { cn } from '../../utils/cn'
import type { RelationFields } from '../../utils/reviewChanges'
import { ItemId, OriginBadges, RelationTypeBadge, ReviewStatusBadge } from './ReviewBadges'
import { RelationEditor } from './RelationEditor'
import { ReviewItemActions } from './ReviewItemActions'
import { ReviewItemShell } from './ReviewItemShell'

interface RelationCardProps {
  relation: ReviewedRelation
  claims: ReviewedClaim[]
  modified: boolean
  isEditing: boolean
  findDuplicate: (fields: RelationFields, exceptId?: string) => string | null
  onEdit: () => void
  onCloseEditor: () => void
  onRemove: () => void
}

/** Source claim, then the relation (support or attack), then the target claim: direction is explicit. */
export function RelationCard({ relation, claims, modified, isEditing, findDuplicate, onEdit, onCloseEditor, onRemove }: RelationCardProps) {
  const updateItem = useReviewStore((state) => state.updateItem)
  const setReviewStatus = useReviewStore((state) => state.setReviewStatus)
  const label = `קשר ${relation.id}`
  const claimById = new Map(claims.map((claim) => [claim.id, claim]))
  const typeDisplay = RELATION_TYPE_DISPLAY[relation.type]

  if (isEditing) {
    return (
      <RelationEditor
        initial={{ sourceClaimId: relation.sourceClaimId, targetClaimId: relation.targetClaimId, type: relation.type }}
        wasApproved={relation.reviewStatus === 'approved'}
        claims={claims}
        findDuplicate={(fields) => findDuplicate(fields, relation.id)}
        onSave={(fields) => {
          updateItem('relation', relation.id, fields)
          onCloseEditor()
        }}
        onCancel={onCloseEditor}
      />
    )
  }

  const endpoint = (role: string, claimId: string) => {
    const claim = claimById.get(claimId)
    return (
      <div className="flex min-w-0 items-start gap-2 rounded-md border border-border/80 bg-surface px-2.5 py-1.5">
        <span className="mt-0.5 shrink-0 text-xs font-medium text-muted">{role}</span>
        <div className="min-w-0 flex-1">
          <ItemId id={claimId} />
          {claim ? (
            <p dir="auto" className="line-clamp-2 text-sm leading-5 break-words text-text">
              {claim.text}
              {claim.reviewStatus === 'rejected' && <span className="text-xs text-danger"> (נדחתה)</span>}
            </p>
          ) : (
            <p className="text-xs text-danger">טענה שאינה קיימת בניתוח זה</p>
          )}
        </div>
      </div>
    )
  }

  return (
    <ReviewItemShell
      entityType="relation"
      id={relation.id}
      status={relation.reviewStatus}
      label={label}
      badges={
        <>
          <ItemId id={relation.id} />
          <RelationTypeBadge type={relation.type} />
          <OriginBadges origin={relation.origin} modified={modified} />
        </>
      }
      aside={<ReviewStatusBadge status={relation.reviewStatus} />}
      actions={
        <ReviewItemActions
          status={relation.reviewStatus}
          origin={relation.origin}
          itemLabel={label}
          onStatusChange={(status) => setReviewStatus('relation', relation.id, status)}
          onEdit={onEdit}
          onRemove={onRemove}
        />
      }
    >
      <div className="space-y-1">
        {endpoint('מקור', relation.sourceClaimId)}
        <p className={cn('flex items-center gap-1.5 ps-3 text-xs font-semibold', typeDisplay?.text ?? 'text-danger')}>
          <ArrowDown className="size-4" aria-hidden="true" />
          {typeDisplay?.verb ?? 'סוג קשר לא תקין'}
        </p>
        {endpoint('יעד', relation.targetClaimId)}
      </div>
    </ReviewItemShell>
  )
}
