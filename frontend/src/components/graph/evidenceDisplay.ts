import { CircleCheck, CircleDashed, FileQuestionMark, Info, SearchX, TriangleAlert, type LucideIcon } from 'lucide-react'
import { BEYOND_PREVIEW_NOTE, MISMATCH_NOTE } from '../../constants/graphConfig'
import type { StatusTone } from '../../constants/statusTones'
import type { EvidenceCheck } from '../../types/graph'

export interface EvidenceDisplay {
  /** Short label, for badges and screen readers. */
  label: string
  icon: LucideIcon
  tone: StatusTone
  /** Why the quote is not marked in the document, when it was found but cannot be marked. */
  note?: string
  /** True only when the document panel can mark this quote. */
  canHighlight: boolean
}

/**
 * The backend's quote check combined with whether its position is exactly the quote. "Found" is
 * only shown as verified in the document when the text at the backend's position is identical.
 */
export function getEvidenceDisplay(check: EvidenceCheck): EvidenceDisplay {
  switch (check.status) {
    case 'found':
      switch (check.highlight.kind) {
        case 'exact':
          return { label: 'הציטוט אותר וסומן במסמך', icon: CircleCheck, tone: 'success', canHighlight: true }
        case 'beyond-preview':
          return { label: 'הציטוט אותר מעבר לתצוגה', icon: Info, tone: 'info', note: BEYOND_PREVIEW_NOTE, canHighlight: false }
        default:
          return { label: 'הציטוט אותר, המיקום אינו תואם', icon: TriangleAlert, tone: 'warning', note: MISMATCH_NOTE, canHighlight: false }
      }
    case 'not_found':
      return { label: 'הציטוט לא אותר במסמך', icon: SearchX, tone: 'warning', canHighlight: false }
    case 'missing':
      return { label: 'לא סופק ציטוט', icon: FileQuestionMark, tone: 'neutral', canHighlight: false }
    default:
      return { label: 'הציטוט לא נבדק', icon: CircleDashed, tone: 'neutral', canHighlight: false }
  }
}
