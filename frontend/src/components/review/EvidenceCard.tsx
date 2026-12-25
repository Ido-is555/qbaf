import { PencilLine } from 'lucide-react'
import { REVIEW_STATUS_DISPLAY } from '../../constants/reviewConfig'
import { useReviewStore } from '../../stores/reviewStore'
import type { ReviewNode } from '../../types/review'
import { Button } from '../common/Button'
import { ItemId, RootBadge, SideBadge } from './ReviewBadges'
import { ReviewItemShell } from './ReviewItemShell'
import type { QuoteInfo } from './reviewListTypes'
import { QuoteEditor } from './QuoteEditor'
import { SourceQuote } from './SourceQuote'

interface EvidenceCardProps {
  /** The claim whose nested evidence this is. */
  claim: ReviewNode
  isRoot: boolean
  quote: QuoteInfo
  isEditing: boolean
  onEdit: () => void
  onCloseEditor: () => void
}

/**
 * The evidence of one claim (its quote). It has no review status of its own: approving or rejecting
 * is done on the claim, and editing the quote is an edit of the claim.
 */
export function EvidenceCard({ claim, isRoot, quote, isEditing, onEdit, onCloseEditor }: EvidenceCardProps) {
  const updateItem = useReviewStore((state) => state.updateItem)

  if (isEditing) {
    return (
      <QuoteEditor
        initial={claim.quote_he}
        claimText={claim.claim_he}
        wasApproved={claim.reviewStatus === 'approved'}
        onSave={(quote_he) => {
          updateItem('claim', claim.id, { claim_he: claim.claim_he, side: claim.side, quote_he })
          onCloseEditor()
        }}
        onCancel={onCloseEditor}
      />
    )
  }

  return (
    <ReviewItemShell
      tab="evidence"
      id={claim.id}
      status={claim.reviewStatus}
      label={`הראייה של טענה ${claim.id}`}
      badges={
        <>
          <ItemId id={claim.id} />
          {isRoot && <RootBadge />}
          <SideBadge side={claim.side} />
        </>
      }
      aside={<span className="text-xs text-muted">טענה: {REVIEW_STATUS_DISPLAY[claim.reviewStatus].label}</span>}
      actions={
        <Button size="sm" variant="ghost" icon={PencilLine} onClick={onEdit} aria-label={`עריכת הציטוט של טענה ${claim.id}`}>
          עריכת הציטוט
        </Button>
      }
    >
      <p dir="auto" className="line-clamp-2 text-xs leading-5 break-words text-muted">
        <span className="font-medium text-text">הטענה: </span>
        {claim.claim_he}
      </p>
      <SourceQuote quote={claim.quote_he} info={quote} showDisclaimer />
    </ReviewItemShell>
  )
}
