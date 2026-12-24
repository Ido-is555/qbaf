import { ShieldQuestion } from 'lucide-react'
import { useReviewStore } from '../../stores/reviewStore'
import type { ReviewedClaim, ReviewedEvidence } from '../../types/review'
import { EvidenceEditor } from './EvidenceEditor'
import { ItemId, OriginBadges, PartyBadge, ReviewStatusBadge } from './ReviewBadges'
import { ReviewItemActions } from './ReviewItemActions'
import { ReviewItemShell } from './ReviewItemShell'
import { SourceQuote } from './SourceQuote'

interface EvidenceCardProps {
  evidence: ReviewedEvidence
  claims: ReviewedClaim[]
  modified: boolean
  isEditing: boolean
  onEdit: () => void
  onCloseEditor: () => void
  onRemove: () => void
  onLocate?: () => void
}

export function EvidenceCard({ evidence, claims, modified, isEditing, onEdit, onCloseEditor, onRemove, onLocate }: EvidenceCardProps) {
  const updateItem = useReviewStore((state) => state.updateItem)
  const setReviewStatus = useReviewStore((state) => state.setReviewStatus)
  const label = `ראייה ${evidence.id}`
  const claimById = new Map(claims.map((claim) => [claim.id, claim]))

  if (isEditing) {
    return (
      <EvidenceEditor
        initial={{ description: evidence.description, party: evidence.party, claimIds: evidence.claimIds }}
        wasApproved={evidence.reviewStatus === 'approved'}
        claims={claims}
        onSave={(fields) => {
          updateItem('evidence', evidence.id, fields)
          onCloseEditor()
        }}
        onCancel={onCloseEditor}
      />
    )
  }

  return (
    <ReviewItemShell
      entityType="evidence"
      id={evidence.id}
      status={evidence.reviewStatus}
      label={label}
      badges={
        <>
          <ItemId id={evidence.id} />
          <PartyBadge party={evidence.party} />
          <OriginBadges origin={evidence.origin} modified={modified} />
        </>
      }
      aside={<ReviewStatusBadge status={evidence.reviewStatus} />}
      actions={
        <ReviewItemActions
          status={evidence.reviewStatus}
          origin={evidence.origin}
          itemLabel={label}
          onStatusChange={(status) => setReviewStatus('evidence', evidence.id, status)}
          onEdit={onEdit}
          onRemove={onRemove}
        />
      }
    >
      <p dir="auto" className="text-sm leading-6 break-words">
        {evidence.description || <span className="text-danger">ללא תיאור</span>}
      </p>
      {evidence.origin === 'extracted' && <SourceQuote source={evidence.source} onLocate={onLocate} />}

      <div className="mt-2 text-xs">
        <span className="text-muted">טענות משויכות: </span>
        {evidence.claimIds.length === 0 ? (
          <span className="text-warning">אין</span>
        ) : (
          <ul className="mt-1 space-y-0.5">
            {evidence.claimIds.map((claimId, index) => {
              const claim = claimById.get(claimId)
              return (
                <li key={`${claimId}-${index}`} className="flex min-w-0 items-baseline gap-1.5">
                  <ItemId id={claimId} />
                  {claim ? (
                    <span dir="auto" className="truncate text-text">
                      {claim.text}
                      {claim.reviewStatus === 'rejected' && <span className="text-danger"> (נדחתה)</span>}
                    </span>
                  ) : (
                    <span className="text-danger">טענה שאינה קיימת בניתוח זה</span>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {/* Approving an extraction is not verification: checking the evidence is a separate stage. */}
      <p className="mt-2 flex items-center gap-1.5 text-xs text-muted">
        <ShieldQuestion className="size-3.5 shrink-0" aria-hidden="true" />
        אימות הראייה: טרם בוצע. אישור החילוץ אינו מאמת את תוכן הראייה.
      </p>
    </ReviewItemShell>
  )
}
