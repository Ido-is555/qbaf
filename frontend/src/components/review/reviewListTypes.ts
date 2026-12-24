import type { ReviewNode, ReviewSession, ReviewTab } from '../../types/review'
import type { EvidenceStatus, ItemFilters } from '../../utils/reviewSelectors'

/** Which item is being edited; `id: null` means a new item is being added. */
export interface EditingTarget {
  tab: ReviewTab
  id: string | null
}

/**
 * How a claim's quote relates to the document panel:
 * - `exact`: the backend's position selects exactly this quote; `onLocate` highlights it;
 * - `mismatch`: the backend reports a position, but the text there is not identical to the quote;
 * - `beyond-preview`: exact, but past the part of the document the panel displays;
 * - `none`: no position (not found, missing, not checked, or edited since the check).
 */
export interface QuoteInfo {
  status: EvidenceStatus
  location: 'exact' | 'mismatch' | 'beyond-preview' | 'none'
  onLocate?: () => void
}

/** Props shared by the claim, evidence and relation lists. */
export interface ReviewListProps {
  session: ReviewSession
  filters: ItemFilters
  editing: EditingTarget | null
  onEditingChange: (editing: EditingTarget | null) => void
  onRemoveRequest: (tab: 'claim' | 'relation', id: string) => void
  onClearFilters: () => void
  getQuote: (node: ReviewNode) => QuoteInfo
}
