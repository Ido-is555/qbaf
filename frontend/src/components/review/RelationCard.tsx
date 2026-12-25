import { ArrowDown, Unlink } from 'lucide-react'
import { RELATION_TYPE_DISPLAY } from '../../constants/reviewConfig'
import { useReviewStore } from '../../stores/reviewStore'
import type { ReviewEdge, ReviewNode } from '../../types/review'
import { cn } from '../../utils/cn'
import type { RelationFields } from '../../utils/reviewChanges'
import { ItemId, OriginBadges, RelationTypeBadge, ReviewStatusBadge, RootBadge } from './ReviewBadges'
import { RelationEditor, type PairConflict } from './RelationEditor'
import { ReviewItemActions } from './ReviewItemActions'
import { ReviewItemShell } from './ReviewItemShell'

interface RelationCardProps {
  relation: ReviewEdge
  claims: ReviewNode[]
  rootId: string
  modified: boolean
  /** A claim at either end was rejected: the relation leaves the graph with it. */
  detached: boolean
  isEditing: boolean
  findPairConflict: (fields: RelationFields, exceptId?: string) => PairConflict | null
  onEdit: () => void
  onCloseEditor: () => void
  onRemove: () => void
}

/** Source claim, then the relation (support or attack), then the target claim: direction is explicit. */
export function RelationCard({ relation, claims, rootId, modified, detached, isEditing, findPairConflict, onEdit, onCloseEditor, onRemove }: RelationCardProps) {
  const updateItem = useReviewStore((state) => state.updateItem)
  const setReviewStatus = useReviewStore((state) => state.setReviewStatus)
  const label = `קשר מ־${relation.source} אל ${relation.target}`
  const claimById = new Map(claims.map((claim) => [claim.id, claim]))
  const typeDisplay = RELATION_TYPE_DISPLAY[relation.type]

  if (isEditing) {
    return (
      <RelationEditor
        initial={{ source: relation.source, target: relation.target, type: relation.type }}
        wasApproved={relation.reviewStatus === 'approved'}
        claims={claims}
        rootId={rootId}
        findPairConflict={(fields) => findPairConflict(fields, relation.id)}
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
          <span className="flex flex-wrap items-center gap-1.5">
            <ItemId id={claimId} />
            {claimId === rootId && <RootBadge />}
          </span>
          {claim ? (
            <p dir="auto" className="line-clamp-2 text-sm leading-5 break-words text-text">
              {claim.claim_he}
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
      tab="relation"
      id={relation.id}
      status={relation.reviewStatus}
      label={label}
      badges={
        <>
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
        {endpoint('מקור', relation.source)}
        <p className={cn('flex items-center gap-1.5 ps-3 text-xs font-semibold', typeDisplay?.text ?? 'text-danger')}>
          <ArrowDown className="size-4" aria-hidden="true" />
          {typeDisplay?.verb ?? 'סוג קשר לא תקין'}
        </p>
        {endpoint('יעד', relation.target)}
      </div>
      {detached && relation.reviewStatus !== 'rejected' && (
        <p className="mt-2 flex items-start gap-1.5 text-xs leading-5 text-warning">
          <Unlink className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          אחת הטענות בקשר נדחתה, ולכן הקשר יוסר מהחישוב יחד איתה. הסטטוס של הקשר עצמו לא שונה.
        </p>
      )}
    </ReviewItemShell>
  )
}
