import type { ReviewEntityType } from '../../types/review'

/** DOM id of an item card, used to bring an item into view from the validation summary. */
export const reviewItemDomId = (entityType: ReviewEntityType, id: string) =>
  `review-item-${entityType}-${encodeURIComponent(id)}`

/** Scrolls an item card into view and focuses it, once the current render has been committed. */
export function focusReviewItem(entityType: ReviewEntityType, id: string) {
  requestAnimationFrame(() => {
    const element = document.getElementById(reviewItemDomId(entityType, id))
    element?.scrollIntoView({ block: 'nearest' })
    element?.focus({ preventScroll: true })
  })
}

/** DOM id of a review tab, referenced by its tab panel. */
export const reviewTabId = (entityType: ReviewEntityType) => `review-tab-${entityType}`
