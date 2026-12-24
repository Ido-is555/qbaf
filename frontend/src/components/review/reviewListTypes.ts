import type { SourceReference } from '../../types/argumentation'
import type { ReviewEntityType, ReviewSession } from '../../types/review'
import type { ItemFilters } from '../../utils/reviewSelectors'

/** Which item is being edited; `id: null` means a new item is being added. */
export interface EditingTarget {
  entityType: ReviewEntityType
  id: string | null
}

/** Props shared by the claim, evidence and relation lists. */
export interface ReviewListProps {
  session: ReviewSession
  filters: ItemFilters
  editing: EditingTarget | null
  onEditingChange: (editing: EditingTarget | null) => void
  onRemoveRequest: (entityType: ReviewEntityType, id: string) => void
  onClearFilters: () => void
  /** Returns a handler when the quote can be located reliably in the displayed document. */
  getLocateHandler: (source: SourceReference | undefined) => (() => void) | undefined
}
