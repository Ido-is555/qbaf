import { FileText, ListChecks } from 'lucide-react'
import { useState } from 'react'
import { PREVIEW_MAX_CHARS } from '../../constants/documentConfig'
import { TAB_DISPLAY } from '../../constants/reviewConfig'
import { useReviewFilters } from '../../hooks/useReviewFilters'
import { useReviewStore } from '../../stores/reviewStore'
import type { EvaluateBlocker, ReviewCounts, ReviewIssue, ReviewNode, ReviewSession, ReviewTab } from '../../types/review'
import { cn } from '../../utils/cn'
import { getClaimRelations, getEvidenceView } from '../../utils/reviewSelectors'
import { locateQuote, type TextRange } from '../../utils/sourceReference'
import { ClaimDependents } from './ClaimDependents'
import { DeleteConfirmationDialog } from './DeleteConfirmationDialog'
import { ItemId } from './ReviewBadges'
import { focusReviewItem } from './reviewDom'
import type { EditingTarget, QuoteInfo } from './reviewListTypes'
import { ReviewActions } from './ReviewActions'
import { ReviewItemsPanel } from './ReviewItemsPanel'
import { SourceDocumentPanel } from './SourceDocumentPanel'

interface ReviewWorkspaceProps {
  session: ReviewSession
  counts: ReviewCounts
  issues: ReviewIssue[]
  evaluateBlockers: EvaluateBlocker[]
}

type NarrowView = 'review' | 'document'

/**
 * Document on the right, review items on the left, side by side whenever the content area is at
 * least 48rem wide (a container query, not a viewport breakpoint). Narrower, a switch shows one
 * panel at a time. Below: validation, the evaluation action and its result.
 */
export function ReviewWorkspace({ session, counts, issues, evaluateBlockers }: ReviewWorkspaceProps) {
  const removeItem = useReviewStore((state) => state.removeItem)
  const [activeTab, setActiveTab] = useState<ReviewTab>('claim')
  const { filters, updateFilters, resetFilters } = useReviewFilters()
  const [editing, setEditing] = useState<EditingTarget | null>(null)
  const [removeTarget, setRemoveTarget] = useState<{ tab: 'claim' | 'relation'; id: string } | null>(null)
  const [highlight, setHighlight] = useState<TextRange | null>(null)
  const [narrowView, setNarrowView] = useState<NarrowView>('review')

  /** The backend's check of a claim's quote, and a highlight action only for an exact match. */
  const getQuote = (node: ReviewNode): QuoteInfo => {
    const view = getEvidenceView(session, node)
    const location = locateQuote(session.sourceText, node.quote_he, view.start, view.end)
    if (location.kind !== 'exact') return { status: view.status, location: location.kind }
    if (location.range.end > PREVIEW_MAX_CHARS) return { status: view.status, location: 'beyond-preview' }
    return {
      status: view.status,
      location: 'exact',
      onLocate: () => {
        setHighlight(location.range)
        setNarrowView('document')
      },
    }
  }

  const showItem = (tab: ReviewTab, id: string, patch: Parameters<typeof resetFilters>[1] = {}) => {
    setActiveTab(tab)
    resetFilters(tab, patch)
    setEditing(null)
    setNarrowView('review')
    focusReviewItem(tab, id)
  }

  const changeTab = (tab: ReviewTab) => {
    setActiveTab(tab)
    setEditing(null)
  }

  const { claim, relation } = counts.byType
  const tabCounts = {
    claim: { total: claim.total, pending: claim.pending },
    evidence: { total: session.items.claim.length, pending: 0 },
    relation: { total: relation.total, pending: relation.pending },
  }

  return (
    <div className="@container space-y-4">
      <div role="group" aria-label="תצוגה" className="flex rounded-lg border border-border bg-surface p-1 @min-[48rem]:hidden">
        {(
          [
            ['review', 'פריטי הסקירה', ListChecks],
            ['document', 'המסמך שנותח', FileText],
          ] as const
        ).map(([view, label, Icon]) => (
          <button
            key={view}
            type="button"
            aria-pressed={narrowView === view}
            onClick={() => setNarrowView(view)}
            className={cn(
              'flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md text-sm font-medium focus-visible:outline-2 focus-visible:outline-accent',
              narrowView === view ? 'bg-accent/10 text-accent' : 'text-muted hover:text-text',
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>

      {/* Side by side, the review panel takes exactly the document panel's height (absolute fill). */}
      <div className="grid gap-4 @min-[48rem]:grid-cols-[minmax(17rem,5fr)_minmax(26rem,7fr)]">
        {/* First in the DOM, so on the right in RTL. */}
        <div className={cn('min-w-0 self-start', narrowView !== 'document' && 'hidden @min-[48rem]:block')}>
          <SourceDocumentPanel filename={session.filename} text={session.sourceText} highlight={highlight} />
        </div>
        <div className={cn('min-w-0 @min-[48rem]:relative', narrowView !== 'review' && 'hidden @min-[48rem]:block')}>
          <ReviewItemsPanel
            session={session}
            tabCounts={tabCounts}
            activeTab={activeTab}
            onTabChange={changeTab}
            filters={filters[activeTab]}
            onFiltersChange={(patch) => updateFilters(activeTab, patch)}
            onClearFilters={() => resetFilters(activeTab)}
            editing={editing}
            onEditingChange={setEditing}
            onRemoveRequest={(tab, id) => setRemoveTarget({ tab, id })}
            getQuote={getQuote}
          />
        </div>
      </div>

      <ReviewActions
        session={session}
        counts={counts}
        issues={issues}
        evaluateBlockers={evaluateBlockers}
        onLocateIssue={(issue) => showItem(issue.tab, issue.entityId)}
        onShowPending={(tab, id) => showItem(tab, id, { status: 'pending' })}
      />

      {removeTarget && (
        <RemoveDialog
          session={session}
          target={removeTarget}
          onConfirm={() => {
            removeItem(removeTarget.tab, removeTarget.id)
            setRemoveTarget(null)
          }}
          onClose={() => setRemoveTarget(null)}
        />
      )}
    </div>
  )
}

function RemoveDialog({
  session,
  target,
  onConfirm,
  onClose,
}: {
  session: ReviewSession
  target: { tab: 'claim' | 'relation'; id: string }
  onConfirm: () => void
  onClose: () => void
}) {
  const relations = target.tab === 'claim' ? getClaimRelations(session.items, target.id) : []
  const blocked = relations.length > 0
  const { singular } = TAB_DISPLAY[target.tab]

  return (
    <DeleteConfirmationDialog title={`הסרת ${singular} שנוספה ידנית`} canConfirm={!blocked} onConfirm={onConfirm} onClose={onClose}>
      <p>
        הפריט <ItemId id={target.id} /> יוסר מהטיוטה. פריטים שהתקבלו מהשרת אינם נמחקים; ניתן רק לדחות אותם.
      </p>
      {blocked && (
        <ClaimDependents relations={relations} intro="לא ניתן להסיר את הטענה כל עוד קשרים מפנים אליה. יש לערוך או להסיר אותם תחילה:" />
      )}
    </DeleteConfirmationDialog>
  )
}
