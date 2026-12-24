import { useReviewStore } from '../../stores/reviewStore'
import type { ReviewedClaim } from '../../types/review'
import type { ClaimDependents as Dependents } from '../../utils/reviewSelectors'
import { ClaimDependents } from './ClaimDependents'
import { ClaimEditor } from './ClaimEditor'
import { ItemId, OriginBadges, PartyBadge, ReviewStatusBadge } from './ReviewBadges'
import { ReviewItemActions } from './ReviewItemActions'
import { ReviewItemShell } from './ReviewItemShell'
import { SourceQuote } from './SourceQuote'

interface ClaimCardProps {
  claim: ReviewedClaim
  modified: boolean
  dependents: Dependents
  isEditing: boolean
  onEdit: () => void
  onCloseEditor: () => void
  onRemove: () => void
  onLocate?: () => void
}

const scoreFormat = new Intl.NumberFormat('he-IL', { maximumFractionDigits: 3 })

export function ClaimCard({ claim, modified, dependents, isEditing, onEdit, onCloseEditor, onRemove, onLocate }: ClaimCardProps) {
  const updateItem = useReviewStore((state) => state.updateItem)
  const setReviewStatus = useReviewStore((state) => state.setReviewStatus)
  const label = `טענה ${claim.id}`

  if (isEditing) {
    return (
      <ClaimEditor
        initial={{ text: claim.text, party: claim.party }}
        wasApproved={claim.reviewStatus === 'approved'}
        onSave={(fields) => {
          updateItem('claim', claim.id, fields)
          onCloseEditor()
        }}
        onCancel={onCloseEditor}
      />
    )
  }

  return (
    <ReviewItemShell
      entityType="claim"
      id={claim.id}
      status={claim.reviewStatus}
      label={label}
      badges={
        <>
          <ItemId id={claim.id} />
          <PartyBadge party={claim.party} />
          <OriginBadges origin={claim.origin} modified={modified} />
        </>
      }
      aside={<ReviewStatusBadge status={claim.reviewStatus} />}
      actions={
        <ReviewItemActions
          status={claim.reviewStatus}
          origin={claim.origin}
          itemLabel={label}
          onStatusChange={(status) => setReviewStatus('claim', claim.id, status)}
          onEdit={onEdit}
          onRemove={onRemove}
        />
      }
    >
      <p dir="auto" className="text-sm leading-6 break-words">
        {claim.text || <span className="text-danger">ללא נוסח</span>}
      </p>
      {claim.origin === 'extracted' && <SourceQuote source={claim.source} onLocate={onLocate} />}
      {claim.baseScore !== undefined && (
        // Shown only when supplied; it is the backend's initial weight, not a computed QBAF strength.
        <p className="mt-1.5 text-xs text-muted">
          ציון בסיס (כפי שסופק): <bdi dir="ltr">{scoreFormat.format(claim.baseScore)}</bdi>
        </p>
      )}
      {claim.reviewStatus === 'rejected' && (
        <ClaimDependents dependents={dependents} intro="הטענה נדחתה. הפריטים הבאים מפנים אליה ודורשים בדיקה:" />
      )}
    </ReviewItemShell>
  )
}
