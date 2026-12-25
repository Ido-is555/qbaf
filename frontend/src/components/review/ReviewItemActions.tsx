import { Check, Pencil, RotateCcw, Trash, X } from 'lucide-react'
import type { ItemOrigin, ReviewStatus } from '../../types/review'
import { Button } from '../common/Button'

interface ReviewItemActionsProps {
  status: ReviewStatus
  origin: ItemOrigin
  /** Accessible context appended to each button, e.g. "טענה a3". */
  itemLabel: string
  onStatusChange: (status: ReviewStatus) => void
  onEdit: () => void
  /** Manual items only: received items are rejected, never deleted. */
  onRemove?: () => void
  /** When set, rejecting is not offered and this explains why (the root claim). */
  rejectUnavailable?: string
}

/** Approve, reject, return to review, edit and (manual items) remove. */
export function ReviewItemActions({ status, origin, itemLabel, onStatusChange, onEdit, onRemove, rejectUnavailable }: ReviewItemActionsProps) {
  return (
    <>
      {status !== 'approved' && (
        <Button size="sm" variant="ghost" icon={Check} onClick={() => onStatusChange('approved')} aria-label={`אישור ${itemLabel}`}>
          אישור
        </Button>
      )}
      {status !== 'rejected' && !rejectUnavailable && (
        <Button size="sm" variant="ghost" icon={X} onClick={() => onStatusChange('rejected')} aria-label={`דחיית ${itemLabel}`}>
          דחייה
        </Button>
      )}
      {status !== 'pending' && (
        <Button size="sm" variant="ghost" icon={RotateCcw} onClick={() => onStatusChange('pending')} aria-label={`החזרת ${itemLabel} לסקירה`}>
          החזרה לסקירה
        </Button>
      )}
      <Button size="sm" variant="ghost" icon={Pencil} onClick={onEdit} aria-label={`עריכת ${itemLabel}`}>
        עריכה
      </Button>
      {origin === 'manual' && onRemove && (
        <span className="ms-auto">
          <Button size="sm" variant="ghost" icon={Trash} onClick={onRemove} aria-label={`הסרת ${itemLabel}`}>
            הסרה
          </Button>
        </span>
      )}
      {rejectUnavailable && <span className="ms-auto text-xs text-muted">{rejectUnavailable}</span>}
    </>
  )
}
