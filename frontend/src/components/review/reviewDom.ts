import type { ReviewTab } from '../../types/review'

/** DOM id of an item card, used to bring an item into view from the validation summary. */
export const reviewItemDomId = (tab: ReviewTab, id: string) => `review-item-${tab}-${encodeURIComponent(id)}`

/** Scrolls an item card into view and focuses it, once the current render has been committed. */
export function focusReviewItem(tab: ReviewTab, id: string) {
  requestAnimationFrame(() => {
    const element = document.getElementById(reviewItemDomId(tab, id))
    element?.scrollIntoView({ block: 'nearest' })
    element?.focus({ preventScroll: true })
  })
}

/** DOM id of a review tab, referenced by its tab panel. */
export const reviewTabId = (tab: ReviewTab) => `review-tab-${tab}`
