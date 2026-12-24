import { FileText, ListChecks } from 'lucide-react'
import { useState } from 'react'
import { PREVIEW_MAX_CHARS } from '../../constants/documentConfig'
import { ENTITY_DISPLAY } from '../../constants/reviewConfig'
import { useReviewFilters } from '../../hooks/useReviewFilters'
import { useSourceDocumentMatch } from '../../hooks/useSourceDocumentMatch'
import { useReviewStore } from '../../stores/reviewStore'
import type { SourceReference } from '../../types/argumentation'
import type { SelectedDocument } from '../../types/document'
import type { GraphBlocker, ReviewCounts, ReviewEntityType, ReviewIssue, ReviewSession } from '../../types/review'
import { cn } from '../../utils/cn'
import { getClaimDependents } from '../../utils/reviewSelectors'
import { resolveQuoteRange, type TextRange } from '../../utils/sourceReference'
import { ClaimDependents } from './ClaimDependents'
import { DeleteConfirmationDialog } from './DeleteConfirmationDialog'
import { ItemId } from './ReviewBadges'
import { focusReviewItem } from './reviewDom'
import type { EditingTarget } from './reviewListTypes'
import { ReviewActions } from './ReviewActions'
import { ReviewItemsPanel } from './ReviewItemsPanel'
import { SourceDocumentPanel } from './SourceDocumentPanel'

interface ReviewWorkspaceProps {
  session: ReviewSession
  localDocument: SelectedDocument | null
  counts: ReviewCounts
  issues: ReviewIssue[]
  graphBlockers: GraphBlocker[]
}

type NarrowView = 'review' | 'document'

/**
 * Document on the right, review items on the left, side by side whenever the content area is at
 * least 48rem wide (a container query, not a viewport breakpoint). Narrower, a switch shows one
 * panel at a time. Below: draft status, validation summary and the continue action.
 */
export function ReviewWorkspace({ session, localDocument, counts, issues, graphBlockers }: ReviewWorkspaceProps) {
  const removeItem = useReviewStore((state) => state.removeItem)
  const [activeTab, setActiveTab] = useState<ReviewEntityType>('claim')
  const { filters, updateFilters, resetFilters } = useReviewFilters()
  const [editing, setEditing] = useState<EditingTarget | null>(null)
  const [removeTarget, setRemoveTarget] = useState<{ entityType: ReviewEntityType; id: string } | null>(null)
  const [highlight, setHighlight] = useState<TextRange | null>(null)
  const [narrowView, setNarrowView] = useState<NarrowView>('review')

  const match = useSourceDocumentMatch(session.original.document, localDocument)
  const documentText = match === 'matched' && localDocument?.content?.format === 'txt' ? localDocument.content.text : null

  /** A locate action exists only when the quote resolves reliably within the displayed text. */
  const getLocateHandler = (source: SourceReference | undefined) => {
    if (documentText === null) return undefined
    const range = resolveQuoteRange(documentText, source)
    if (!range || range.end > PREVIEW_MAX_CHARS) return undefined
    return () => {
      setHighlight(range)
      setNarrowView('document')
    }
  }

  const locateIssue = (issue: ReviewIssue) => {
    setActiveTab(issue.entityType)
    resetFilters(issue.entityType, issue.code === 'pending-items' ? { status: 'pending' } : {})
    setEditing(null)
    setNarrowView('review')
    focusReviewItem(issue.entityType, issue.entityId)
  }

  const changeTab = (entityType: ReviewEntityType) => {
    setActiveTab(entityType)
    setEditing(null)
  }

  return (
    <div className="@container space-y-4">
      <div role="group" aria-label="תצוגה" className="flex rounded-lg border border-border bg-surface p-1 @min-[48rem]:hidden">
        {(
          [
            ['review', 'פריטי הסקירה', ListChecks],
            ['document', 'המסמך המקורי', FileText],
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
          <SourceDocumentPanel identity={session.original.document} localDocument={localDocument} match={match} highlight={highlight} />
        </div>
        <div className={cn('min-w-0 @min-[48rem]:relative', narrowView !== 'review' && 'hidden @min-[48rem]:block')}>
          <ReviewItemsPanel
            session={session}
            counts={counts}
            activeTab={activeTab}
            onTabChange={changeTab}
            filters={filters[activeTab]}
            onFiltersChange={(patch) => updateFilters(activeTab, patch)}
            onClearFilters={() => resetFilters(activeTab)}
            editing={editing}
            onEditingChange={setEditing}
            onRemoveRequest={(entityType, id) => setRemoveTarget({ entityType, id })}
            getLocateHandler={getLocateHandler}
          />
        </div>
      </div>

      <ReviewActions session={session} issues={issues} graphBlockers={graphBlockers} onLocateIssue={locateIssue} />

      {removeTarget && (
        <RemoveDialog
          session={session}
          target={removeTarget}
          onConfirm={() => {
            removeItem(removeTarget.entityType, removeTarget.id)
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
  target: { entityType: ReviewEntityType; id: string }
  onConfirm: () => void
  onClose: () => void
}) {
  const dependents =
    target.entityType === 'claim' ? getClaimDependents(session.items, target.id) : { evidence: [], relations: [] }
  const blocked = dependents.evidence.length > 0 || dependents.relations.length > 0
  const { singular } = ENTITY_DISPLAY[target.entityType]

  return (
    <DeleteConfirmationDialog title={`הסרת ${singular} שנוספה ידנית`} canConfirm={!blocked} onConfirm={onConfirm} onClose={onClose}>
      <p>
        הפריט <ItemId id={target.id} /> יוסר מהטיוטה. פריטים שחולצו מהמסמך אינם נמחקים לעולם; ניתן רק לדחות אותם.
      </p>
      {blocked && (
        <ClaimDependents
          dependents={dependents}
          intro="לא ניתן להסיר את הטענה כל עוד פריטים אחרים מפנים אליה. יש לעדכן או להסיר אותם תחילה:"
        />
      )}
    </DeleteConfirmationDialog>
  )
}
