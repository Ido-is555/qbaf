import { useRef, type KeyboardEvent } from 'react'
import { ENTITY_DISPLAY, ENTITY_TYPES } from '../../constants/reviewConfig'
import type { ReviewCounts, ReviewEntityType } from '../../types/review'
import { cn } from '../../utils/cn'
import { reviewTabId } from './reviewDom'

interface ReviewTabsProps {
  active: ReviewEntityType
  counts: ReviewCounts
  panelId: string
  onChange: (entityType: ReviewEntityType) => void
}

const numberFormat = new Intl.NumberFormat('he-IL')

/**
 * Claims, evidence and relations tabs (WAI-ARIA tabs pattern with automatic activation). Arrow keys
 * follow the visual order, which is right to left in RTL.
 */
export function ReviewTabs({ active, counts, panelId, onChange }: ReviewTabsProps) {
  const listRef = useRef<HTMLDivElement>(null)

  const handleKeyDown = (event: KeyboardEvent) => {
    const index = ENTITY_TYPES.indexOf(active)
    const step = { ArrowLeft: 1, ArrowRight: -1 }[event.key as 'ArrowLeft' | 'ArrowRight']
    let next: number | null = step === undefined ? null : (index + step + ENTITY_TYPES.length) % ENTITY_TYPES.length
    if (event.key === 'Home') next = 0
    if (event.key === 'End') next = ENTITY_TYPES.length - 1
    if (next === null) return
    event.preventDefault()
    onChange(ENTITY_TYPES[next])
    listRef.current?.querySelectorAll<HTMLButtonElement>('[role=tab]')[next]?.focus()
  }

  return (
    <div ref={listRef} role="tablist" aria-label="סוגי פריטים לסקירה" onKeyDown={handleKeyDown} className="flex gap-1 border-b border-border px-3">
      {ENTITY_TYPES.map((entityType) => {
        const selected = entityType === active
        const { total, pending } = counts.byType[entityType]
        return (
          <button
            key={entityType}
            id={reviewTabId(entityType)}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={panelId}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(entityType)}
            className={cn(
              '-mb-px flex h-11 items-center gap-1.5 border-b-2 px-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent',
              selected ? 'border-accent text-accent' : 'border-transparent text-muted hover:text-text',
            )}
          >
            {ENTITY_DISPLAY[entityType].tab}
            <span className="text-xs font-normal text-muted">({numberFormat.format(total)})</span>
            {pending > 0 && (
              <span className="rounded-full bg-surface-muted px-1.5 text-[0.6875rem] font-semibold text-text" aria-label={`${numberFormat.format(pending)} ממתינים`}>
                {numberFormat.format(pending)}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
