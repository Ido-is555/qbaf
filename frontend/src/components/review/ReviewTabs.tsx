import { useRef, type KeyboardEvent } from 'react'
import { REVIEW_TABS, TAB_DISPLAY } from '../../constants/reviewConfig'
import type { ReviewTab } from '../../types/review'
import { cn } from '../../utils/cn'
import { reviewTabId } from './reviewDom'

export type TabCounts = Record<ReviewTab, { total: number; pending: number }>

interface ReviewTabsProps {
  active: ReviewTab
  counts: TabCounts
  panelId: string
  onChange: (tab: ReviewTab) => void
}

const numberFormat = new Intl.NumberFormat('he-IL')

/**
 * Claims, evidence and relations tabs (WAI-ARIA tabs pattern with automatic activation). Arrow keys
 * follow the visual order, which is right to left in RTL.
 */
export function ReviewTabs({ active, counts, panelId, onChange }: ReviewTabsProps) {
  const listRef = useRef<HTMLDivElement>(null)

  const handleKeyDown = (event: KeyboardEvent) => {
    const index = REVIEW_TABS.indexOf(active)
    const step = { ArrowLeft: 1, ArrowRight: -1 }[event.key as 'ArrowLeft' | 'ArrowRight']
    let next: number | null = step === undefined ? null : (index + step + REVIEW_TABS.length) % REVIEW_TABS.length
    if (event.key === 'Home') next = 0
    if (event.key === 'End') next = REVIEW_TABS.length - 1
    if (next === null) return
    event.preventDefault()
    onChange(REVIEW_TABS[next])
    listRef.current?.querySelectorAll<HTMLButtonElement>('[role=tab]')[next]?.focus()
  }

  return (
    <div ref={listRef} role="tablist" aria-label="סוגי פריטים לסקירה" onKeyDown={handleKeyDown} className="flex gap-1 border-b border-border px-3">
      {REVIEW_TABS.map((tab) => {
        const selected = tab === active
        const { total, pending } = counts[tab]
        return (
          <button
            key={tab}
            id={reviewTabId(tab)}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={panelId}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab)}
            className={cn(
              '-mb-px flex h-11 items-center gap-1.5 border-b-2 px-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent',
              selected ? 'border-accent text-accent' : 'border-transparent text-muted hover:text-text',
            )}
          >
            {TAB_DISPLAY[tab].tab}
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
