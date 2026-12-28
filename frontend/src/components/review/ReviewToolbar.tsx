import { Plus, Search } from 'lucide-react'
import { useId, type ReactNode } from 'react'
import { INPUT_CLASSES, SELECT_CLASSES } from '../../constants/formStyles'
import {
  EVIDENCE_STATUSES,
  QUOTE_STATUS_DISPLAY,
  RELATION_TYPE_DISPLAY,
  REVIEW_STATUSES,
  REVIEW_STATUS_DISPLAY,
  SIDE_DISPLAY,
  SIDES,
  TAB_DISPLAY,
} from '../../constants/reviewConfig'
import type { EdgeType, Side } from '../../types/qbaf'
import type { ReviewStatus, ReviewTab } from '../../types/review'
import type { EvidenceStatus, ItemFilters } from '../../utils/reviewSelectors'
import { Button } from '../common/Button'

interface ReviewToolbarProps {
  tab: ReviewTab
  filters: ItemFilters
  onFiltersChange: (patch: Partial<ItemFilters>) => void
  onAdd: () => void
  addDisabled: boolean
}

const SEARCH_PLACEHOLDER: Record<ReviewTab, string> = {
  claim: 'חיפוש בנוסח הטענות',
  evidence: 'חיפוש בציטוט ובטענה',
  relation: 'חיפוש לפי נוסח הטענות',
}

/** Search, two filters and "add" for the active tab. Wraps onto two rows in narrow panels. */
export function ReviewToolbar({ tab, filters, onFiltersChange, onAdd, addDisabled }: ReviewToolbarProps) {
  const id = useId()
  const addLabel = TAB_DISPLAY[tab].add

  const select = (key: string, label: string, value: string, onChange: (value: string) => void, options: ReactNode) => (
    <div>
      <label htmlFor={`${id}-${key}`} className="sr-only">
        {label}
      </label>
      <select id={`${id}-${key}`} value={value} onChange={(event) => onChange(event.target.value)} className={SELECT_CLASSES}>
        {options}
      </select>
    </div>
  )

  const statusFilter =
    tab === 'evidence'
      ? select('quote', 'סינון לפי בדיקת הציטוט', filters.quoteStatus, (value) => onFiltersChange({ quoteStatus: value as EvidenceStatus | 'all' }), (
          <>
            <option value="all">כל מצבי הציטוט</option>
            {EVIDENCE_STATUSES.map((status) => (
              <option key={status} value={status}>
                {QUOTE_STATUS_DISPLAY[status].label}
              </option>
            ))}
          </>
        ))
      : select('status', 'סינון לפי סטטוס סקירה', filters.status, (value) => onFiltersChange({ status: value as ReviewStatus | 'all' }), (
          <>
            <option value="all">כל הסטטוסים</option>
            {REVIEW_STATUSES.map((status) => (
              <option key={status} value={status}>
                {REVIEW_STATUS_DISPLAY[status].label}
              </option>
            ))}
          </>
        ))

  const secondFilter =
    tab === 'relation'
      ? select('type', 'סינון לפי סוג קשר', filters.relationType, (value) => onFiltersChange({ relationType: value as EdgeType | 'all' }), (
          <>
            <option value="all">כל סוגי הקשרים</option>
            {(['support', 'attack'] as const).map((type) => (
              <option key={type} value={type}>
                {RELATION_TYPE_DISPLAY[type].label}
              </option>
            ))}
          </>
        ))
      : select('side', 'סינון לפי צד', filters.side, (value) => onFiltersChange({ side: value as Side | 'all' }), (
          <>
            <option value="all">כל הצדדים</option>
            {SIDES.map((side) => (
              <option key={side} value={side}>
                {SIDE_DISPLAY[side].label}
              </option>
            ))}
          </>
        ))

  return (
    <div className="@container border-b border-border px-3 py-2.5">
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-2 @min-[34rem]:grid-cols-[minmax(0,1fr)_auto_auto_auto]">
        <div className="relative col-span-3 @min-[34rem]:col-span-1">
          <label htmlFor={`${id}-search`} className="sr-only">
            {SEARCH_PLACEHOLDER[tab]}
          </label>
          <Search className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            id={`${id}-search`}
            type="search"
            dir="auto"
            value={filters.query}
            onChange={(event) => onFiltersChange({ query: event.target.value })}
            placeholder={SEARCH_PLACEHOLDER[tab]}
            className={`${INPUT_CLASSES} ps-8`}
          />
        </div>
        {statusFilter}
        {secondFilter}
        {addLabel && (
          <div>
            <Button icon={Plus} onClick={onAdd} disabled={addDisabled}>
              {addLabel}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
