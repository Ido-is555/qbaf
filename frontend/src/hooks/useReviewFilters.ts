import { useCallback, useState } from 'react'
import type { ReviewTab } from '../types/review'
import { EMPTY_FILTERS, type ItemFilters } from '../utils/reviewSelectors'

type FiltersByTab = Record<ReviewTab, ItemFilters>

const INITIAL: FiltersByTab = { claim: EMPTY_FILTERS, evidence: EMPTY_FILTERS, relation: EMPTY_FILTERS }

/** Search and filter state for each review tab, kept while switching tabs. */
export function useReviewFilters() {
  const [filters, setFilters] = useState<FiltersByTab>(INITIAL)

  const updateFilters = useCallback(
    (tab: ReviewTab, patch: Partial<ItemFilters>) =>
      setFilters((current) => ({ ...current, [tab]: { ...current[tab], ...patch } })),
    [],
  )

  const resetFilters = useCallback(
    (tab: ReviewTab, patch: Partial<ItemFilters> = {}) =>
      setFilters((current) => ({ ...current, [tab]: { ...EMPTY_FILTERS, ...patch } })),
    [],
  )

  return { filters, updateFilters, resetFilters }
}
