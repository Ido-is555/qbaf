import { Plus, Search } from 'lucide-react'
import { useId } from 'react'
import { INPUT_CLASSES, SELECT_CLASSES } from '../../constants/formStyles'
import {
  ENTITY_DISPLAY,
  PARTIES,
  PARTY_DISPLAY,
  RELATION_TYPE_DISPLAY,
  REVIEW_STATUSES,
  REVIEW_STATUS_DISPLAY,
} from '../../constants/reviewConfig'
import type { Party, RelationType } from '../../types/argumentation'
import type { ReviewEntityType, ReviewStatus } from '../../types/review'
import type { ItemFilters } from '../../utils/reviewSelectors'
import { Button } from '../common/Button'

interface ReviewToolbarProps {
  entityType: ReviewEntityType
  filters: ItemFilters
  onFiltersChange: (patch: Partial<ItemFilters>) => void
  onAdd: () => void
  addDisabled: boolean
}

const SEARCH_PLACEHOLDER: Record<ReviewEntityType, string> = {
  claim: 'חיפוש בנוסח הטענות',
  evidence: 'חיפוש בתיאור ובציטוט',
  relation: 'חיפוש לפי נוסח הטענות',
}

/** Search, filters and "add" for the active tab. Wraps onto two rows in narrow panels. */
export function ReviewToolbar({ entityType, filters, onFiltersChange, onAdd, addDisabled }: ReviewToolbarProps) {
  const id = useId()

  return (
    <div className="@container border-b border-border px-3 py-2.5">
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-2 @min-[34rem]:grid-cols-[minmax(0,1fr)_auto_auto_auto]">
        <div className="relative col-span-3 @min-[34rem]:col-span-1">
          <label htmlFor={`${id}-search`} className="sr-only">
            {SEARCH_PLACEHOLDER[entityType]}
          </label>
          <Search className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            id={`${id}-search`}
            type="search"
            dir="auto"
            value={filters.query}
            onChange={(event) => onFiltersChange({ query: event.target.value })}
            placeholder={SEARCH_PLACEHOLDER[entityType]}
            className={`${INPUT_CLASSES} ps-8`}
          />
        </div>

        <div>
          <label htmlFor={`${id}-status`} className="sr-only">
            סינון לפי סטטוס סקירה
          </label>
          <select
            id={`${id}-status`}
            value={filters.status}
            onChange={(event) => onFiltersChange({ status: event.target.value as ReviewStatus | 'all' })}
            className={SELECT_CLASSES}
          >
            <option value="all">כל הסטטוסים</option>
            {REVIEW_STATUSES.map((status) => (
              <option key={status} value={status}>
                {REVIEW_STATUS_DISPLAY[status].label}
              </option>
            ))}
          </select>
        </div>

        {entityType === 'relation' ? (
          <div>
            <label htmlFor={`${id}-type`} className="sr-only">
              סינון לפי סוג קשר
            </label>
            <select
              id={`${id}-type`}
              value={filters.relationType}
              onChange={(event) => onFiltersChange({ relationType: event.target.value as RelationType | 'all' })}
              className={SELECT_CLASSES}
            >
              <option value="all">כל סוגי הקשרים</option>
              {(['support', 'attack'] as const).map((type) => (
                <option key={type} value={type}>
                  {RELATION_TYPE_DISPLAY[type].label}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div>
            <label htmlFor={`${id}-party`} className="sr-only">
              סינון לפי צד
            </label>
            <select
              id={`${id}-party`}
              value={filters.party}
              onChange={(event) => onFiltersChange({ party: event.target.value as Party | 'all' })}
              className={SELECT_CLASSES}
            >
              <option value="all">כל הצדדים</option>
              {PARTIES.map((party) => (
                <option key={party} value={party}>
                  {PARTY_DISPLAY[party].label}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <Button icon={Plus} onClick={onAdd} disabled={addDisabled}>
            {ENTITY_DISPLAY[entityType].add}
          </Button>
        </div>
      </div>
    </div>
  )
}
