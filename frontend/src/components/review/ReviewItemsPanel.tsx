import type { ReviewSession, ReviewTab } from '../../types/review'
import type { ItemFilters } from '../../utils/reviewSelectors'
import { Card } from '../common/Card'
import { ClaimList } from './ClaimList'
import { EvidenceList } from './EvidenceList'
import { RelationList } from './RelationList'
import { reviewTabId } from './reviewDom'
import type { EditingTarget, QuoteInfo } from './reviewListTypes'
import type { ReviewNode } from '../../types/review'
import { ReviewTabs, type TabCounts } from './ReviewTabs'
import { ReviewToolbar } from './ReviewToolbar'

interface ReviewItemsPanelProps {
  session: ReviewSession
  tabCounts: TabCounts
  activeTab: ReviewTab
  onTabChange: (tab: ReviewTab) => void
  filters: ItemFilters
  onFiltersChange: (patch: Partial<ItemFilters>) => void
  onClearFilters: () => void
  editing: EditingTarget | null
  onEditingChange: (editing: EditingTarget | null) => void
  onRemoveRequest: (tab: 'claim' | 'relation', id: string) => void
  getQuote: (node: ReviewNode) => QuoteInfo
}

const PANEL_ID = 'review-items-panel'
const LISTS = { claim: ClaimList, evidence: EvidenceList, relation: RelationList }

/** Tabs, toolbar and the scrolling list of the active tab. Same height as the document panel. */
export function ReviewItemsPanel(props: ReviewItemsPanelProps) {
  const { session, tabCounts, activeTab, onTabChange, filters, onFiltersChange, editing, onEditingChange } = props
  const List = LISTS[activeTab]

  return (
    <Card as="section" aria-labelledby="review-items-title" className="flex h-[calc(var(--spacing-preview)+3rem)] min-w-0 flex-col overflow-hidden @min-[48rem]:absolute @min-[48rem]:inset-0 @min-[48rem]:h-auto">
      <h2 id="review-items-title" className="sr-only">
        פריטי הסקירה
      </h2>
      <ReviewTabs active={activeTab} counts={tabCounts} panelId={PANEL_ID} onChange={onTabChange} />
      <ReviewToolbar
        tab={activeTab}
        filters={filters}
        onFiltersChange={onFiltersChange}
        onAdd={() => onEditingChange({ tab: activeTab, id: null })}
        addDisabled={editing?.tab === activeTab && editing.id === null}
      />
      <div
        id={PANEL_ID}
        role="tabpanel"
        aria-labelledby={reviewTabId(activeTab)}
        tabIndex={0}
        className="min-h-0 flex-1 overflow-y-auto p-3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
      >
        <List
          session={session}
          filters={filters}
          editing={editing}
          onEditingChange={onEditingChange}
          onRemoveRequest={props.onRemoveRequest}
          onClearFilters={props.onClearFilters}
          getQuote={props.getQuote}
        />
      </div>
    </Card>
  )
}
