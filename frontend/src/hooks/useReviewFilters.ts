import { useCallback, useState } from 'react'
import type { ReviewEntityType } from '../types/review'
import { EMPTY_FILTERS, type ItemFilters } from '../utils/reviewSelectors'

type FiltersByType = Record<ReviewEntityType, ItemFilters>

const INITIAL: FiltersByType = { claim: EMPTY_FILTERS, evidence: EMPTY_FILTERS, relation: EMPTY_FILTERS }

/** Search and filter state for each review tab, kept while switching tabs. */
export function useReviewFilters() {
  const [filters, setFilters] = useState<FiltersByType>(INITIAL)

  const updateFilters = useCallback(
    (entityType: ReviewEntityType, patch: Partial<ItemFilters>) =>
      setFilters((current) => ({ ...current, [entityType]: { ...current[entityType], ...patch } })),
    [],
  )

  const resetFilters = useCallback(
    (entityType: ReviewEntityType, patch: Partial<ItemFilters> = {}) =>
      setFilters((current) => ({ ...current, [entityType]: { ...EMPTY_FILTERS, ...patch } })),
    [],
  )

  return { filters, updateFilters, resetFilters }
}
