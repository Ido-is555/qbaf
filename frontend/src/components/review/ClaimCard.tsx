import { useReviewStore } from '../../stores/reviewStore'
import type { ReviewEdge, ReviewNode } from '../../types/review'
import { ClaimDependents } from './ClaimDependents'
import { ClaimEditor } from './ClaimEditor'
import { ItemId, OriginBadges, ReviewStatusBadge, RootBadge, SideBadge } from './ReviewBadges'
import { ReviewItemActions } from './ReviewItemActions'
import { ReviewItemShell } from './ReviewItemShell'
import type { QuoteInfo } from './reviewListTypes'
import { SourceQuote } from './SourceQuote'

interface ClaimCardProps {
  claim: ReviewNode
  isRoot: boolean
  /** speaker_he as extracted, when present. */
  speaker?: string
  modified: boolean
  relations: ReviewEdge[]
  quote: QuoteInfo
  isEditing: boolean
  onEdit: () => void
  onCloseEditor: () => void
  onRemove: () => void
}

export function ClaimCard({ claim, isRoot, speaker, modified, relations, quote, isEditing, onEdit, onCloseEditor, onRemove }: ClaimCardProps) {
  const updateItem = useReviewStore((state) => state.updateItem)
  const setReviewStatus = useReviewStore((state) => state.setReviewStatus)
  const label = `טענה ${claim.id}`

  if (isEditing) {
    return (
      <ClaimEditor
        initial={{ claim_he: claim.claim_he, side: claim.side, quote_he: claim.quote_he }}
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
      tab="claim"
      id={claim.id}
      status={claim.reviewStatus}
      label={isRoot ? `${label}, הטענה המרכזית` : label}
      isRoot={isRoot}
      badges={
        <>
          <ItemId id={claim.id} />
          {isRoot && <RootBadge />}
          <SideBadge side={claim.side} />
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
          rejectUnavailable={isRoot ? 'הטענה המרכזית אינה ניתנת לדחייה.' : undefined}
        />
      }
    >
      <p dir="auto" className="text-sm leading-6 break-words">
        {claim.claim_he || <span className="text-danger">ללא נוסח</span>}
      </p>
      {speaker && <p className="mt-0.5 text-xs text-muted">דובר לפי החילוץ: {speaker}</p>}
      <SourceQuote quote={claim.quote_he} info={quote} />
      {claim.reviewStatus === 'rejected' && (
        <ClaimDependents relations={relations} intro="הטענה נדחתה ותוסר מהחישוב. גם הקשרים שלה יוסרו:" />
      )}
    </ReviewItemShell>
  )
}
