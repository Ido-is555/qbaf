import { ReactFlowProvider, useReactFlow } from '@xyflow/react'
import { CircleCheck, FileText, Info, PanelLeftClose, PanelLeftOpen, PanelRightClose, X } from 'lucide-react'
import { useMemo, useState, type KeyboardEvent } from 'react'
import { STATUS_TONE_TEXT } from '../../constants/statusTones'
import { useArgumentGraph } from '../../hooks/useArgumentGraph'
import { useAutoFit } from '../../hooks/useAutoFit'
import { useFullscreen } from '../../hooks/useFullscreen'
import type { EvaluatedGraph } from '../../utils/evaluatedSelectors'
import { getNodeRelations, issuesForEdge } from '../../utils/graphElements'
import { cn } from '../../utils/cn'
import { Card } from '../common/Card'
import { SourceDocumentPanel } from '../review/SourceDocumentPanel'
import { EdgeDetails } from './EdgeDetails'
import { getEvidenceDisplay } from './evidenceDisplay'
import { GraphCanvas } from './GraphCanvas'
import { GraphLegend } from './GraphLegend'
import { GraphOverviewDetails } from './GraphOverviewDetails'
import { GraphToolbar } from './GraphToolbar'
import { NodeDetails } from './NodeDetails'
import { PanelRail } from './PanelRail'

const SOURCE_PANEL_ID = 'graph-source-panel'

/**
 * The document starts open where it fits beside the graph without crowding it (wide screens) and
 * where it is stacked below the graph anyway (narrow screens). In between it starts as a rail, one
 * click away, so the graph gets the width.
 */
function sourceOpenByDefault() {
  return window.matchMedia('(min-width: 1440px), (max-width: 819px)').matches
}

/** The graph workspace of one evaluated result. Give it a new React key per result. */
export function GraphWorkspace({ evaluated }: { evaluated: EvaluatedGraph }) {
  return (
    <ReactFlowProvider>
      <Workspace evaluated={evaluated} />
    </ReactFlowProvider>
  )
}

function PanelToggle({ label, icon: Icon, onClick }: { label: string; icon: typeof X; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-expanded={true}
      title={label}
      className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-muted hover:text-text focus-visible:outline-2 focus-visible:outline-accent"
    >
      <Icon className="size-4" aria-hidden="true" />
    </button>
  )
}

/**
 * Three panels: the analysed document (right), the graph (centre) and the selection's details
 * (left). The side panels collapse independently; on narrower workspaces the panels stack.
 */
function Workspace({ evaluated }: { evaluated: EvaluatedGraph }) {
  const { graph, qbaf, sourceText, filename } = evaluated
  const view = useArgumentGraph(evaluated)
  const { selection } = view
  const [sourceOpen, setSourceOpen] = useState(sourceOpenByDefault)
  const [detailsOpen, setDetailsOpen] = useState(true)
  const { ref: graphCardRef, isFullscreen, isSupported: fullscreenSupported, toggle: toggleFullscreen } = useFullscreen<HTMLElement>()
  const { setCenter, getZoom } = useReactFlow()
  const autoFit = useAutoFit()

  const nodesById = useMemo(() => new Map(graph.nodes.map((node) => [node.id, node])), [graph])
  const mismatchedQuoteIds = useMemo(
    () => view.nodes.filter((node) => node.data.evidence.highlight.kind === 'mismatch').map((node) => node.id),
    [view.nodes],
  )

  const selectedNode = selection?.kind === 'node' ? view.nodes.find((node) => node.id === selection.id) : undefined
  const selectedEdge = selection?.kind === 'edge' ? graph.edges[view.edgeIndex(selection.id)] : undefined
  const evidenceDisplay = selectedNode ? getEvidenceDisplay(selectedNode.data.evidence) : null
  const { highlight: quoteHighlight } = selectedNode?.data.evidence ?? {}
  const highlightRange = quoteHighlight?.kind === 'exact' ? quoteHighlight.range : null

  /** Selects a claim chosen outside the canvas and brings it into view. */
  const focusNode = (id: string) => {
    view.selectNode(id)
    const center = view.centerOf(id)
    if (!center) return
    autoFit.markViewChosen()
    void setCenter(center.x, center.y, { zoom: Math.max(getZoom(), 0.8), duration: 300 })
  }

  /** Back to the automatic layout, in the default readable view. */
  const resetLayout = () => {
    view.resetLayout()
    requestAnimationFrame(() => autoFit.showReadable(200))
  }

  const locateQuote = () => {
    setSourceOpen(true)
    // Scrolls only the document text: scrollIntoView would also scroll the page and the clipped
    // panels around it, shifting the workspace out of place.
    requestAnimationFrame(() => {
      const mark = document.querySelector<HTMLElement>(`#${SOURCE_PANEL_ID} mark`)
      const scroller = mark?.closest('pre')
      if (!mark || !scroller) return
      const offset = mark.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop
      scroller.scrollTo({ top: offset - scroller.clientHeight / 2 + mark.offsetHeight / 2, behavior: 'smooth' })
    })
  }

  const handleCanvasKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && selection) view.clearSelection()
  }

  const sourceNotice = selectedNode && evidenceDisplay && (
    <p
      role="status"
      className={cn(
        'flex shrink-0 items-start gap-2 border-b border-border px-5 py-2 text-xs leading-5',
        evidenceDisplay.canHighlight ? 'bg-success/5' : 'bg-warning/5',
      )}
    >
      {evidenceDisplay.canHighlight ? (
        <CircleCheck className={cn('mt-0.5 size-3.5 shrink-0', STATUS_TONE_TEXT.success)} aria-hidden="true" />
      ) : (
        <Info className={cn('mt-0.5 size-3.5 shrink-0', STATUS_TONE_TEXT[evidenceDisplay.tone])} aria-hidden="true" />
      )}
      <span className="text-text">
        {evidenceDisplay.canHighlight ? (
          <>
            הציטוט של טענה <bdi dir="ltr">{selectedNode.id}</bdi> מסומן במסמך.
          </>
        ) : (
          <>
            טענה <bdi dir="ltr">{selectedNode.id}</bdi>: {evidenceDisplay.label}. הציטוט אינו מסומן במסמך; הפירוט בחלונית הפרטים.
          </>
        )}
      </span>
    </p>
  )

  return (
    <div className="@container min-h-0 flex-1">
      <div
        className={cn(
          'relative grid grid-cols-1 gap-3 [grid-template-areas:"graph"_"details"_"source"]',
          '@min-[44rem]:h-full @min-[44rem]:grid-cols-[auto_minmax(0,1fr)_auto] @min-[44rem]:[grid-template-areas:"source_graph_details"]',
          // From lg the workspace fills the height the page leaves it; below lg it has a fixed height.
          'lg:@min-[44rem]:grid-rows-[minmax(22rem,1fr)] max-lg:@min-[44rem]:grid-rows-[30rem]',
          // Between 44rem and 64rem an open document is a drawer over the graph, so the graph keeps its width.
          sourceOpen && '@min-[44rem]:@max-[64rem]:grid-cols-[minmax(0,1fr)_auto] @min-[44rem]:@max-[64rem]:[grid-template-areas:"graph_details"]',
        )}
      >
        {/* Document */}
        {sourceOpen ? (
          <div
            id={SOURCE_PANEL_ID}
            className="min-w-0 [grid-area:source] @min-[44rem]:w-[clamp(14rem,21cqw,20rem)] @min-[44rem]:@max-[64rem]:absolute @min-[44rem]:@max-[64rem]:inset-y-0 @min-[44rem]:@max-[64rem]:start-0 @min-[44rem]:@max-[64rem]:z-20 @min-[44rem]:@max-[64rem]:w-[min(21rem,55cqw)] @min-[44rem]:@max-[64rem]:rounded-xl @min-[44rem]:@max-[64rem]:shadow-2xl"
          >
            <SourceDocumentPanel
              filename={filename}
              text={sourceText}
              highlight={highlightRange}
              notice={sourceNotice}
              className="h-[26rem] [--spacing-preview:100%] @min-[44rem]:h-full"
              actions={<PanelToggle label="הסתרת המסמך" icon={PanelRightClose} onClick={() => setSourceOpen(false)} />}
            />
          </div>
        ) : (
          <PanelRail label="הצגת המסמך" icon={FileText} onExpand={() => setSourceOpen(true)} className="[grid-area:source]" />
        )}

        {/* Graph */}
        <Card
          as="section"
          ref={graphCardRef}
          aria-labelledby="graph-canvas-title"
          className="@container/graph flex h-[28rem] min-w-0 flex-col overflow-hidden [grid-area:graph] @min-[44rem]:h-auto [&:fullscreen]:h-dvh [&:fullscreen]:rounded-none [&:fullscreen]:border-0"
        >
          <div className="flex min-h-11 shrink-0 items-center justify-between gap-3 border-b border-border px-3 py-1">
            <h2 id="graph-canvas-title" className="min-w-0 truncate text-sm font-semibold text-text">
              מפת הטיעונים
              <span className="ms-2 text-xs font-normal text-muted @max-[36rem]/graph:sr-only">
                {graph.nodes.length} טענות · {graph.edges.length} קשרים
              </span>
            </h2>
            <GraphToolbar
              isFullscreen={isFullscreen}
              fullscreenSupported={fullscreenSupported}
              onToggleFullscreen={toggleFullscreen}
              onResetLayout={resetLayout}
              hasSelection={selection !== null}
              onClearSelection={view.clearSelection}
              onFit={() => autoFit.fitAll(200)}
              onViewChosen={autoFit.markViewChosen}
            />
          </div>
          <div className="min-h-0 flex-1" onKeyDown={handleCanvasKeyDown}>
            <GraphCanvas
              nodes={view.nodes}
              edges={view.edges}
              highlight={view.highlight}
              onNodesChange={view.onNodesChange}
              onEdgesChange={view.onEdgesChange}
              onMoveStart={autoFit.onMoveStart}
              containerRef={autoFit.observe}
              onInit={() => autoFit.showReadable()}
            />
          </div>
          <GraphLegend />
        </Card>

        {/* Details */}
        {detailsOpen ? (
          <Card
            as="section"
            aria-labelledby="graph-details-title"
            className="flex min-w-0 flex-col overflow-hidden [grid-area:details] @min-[44rem]:w-[clamp(15rem,21cqw,20rem)]"
          >
            <div className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-border ps-5 pe-3">
              <h2 id="graph-details-title" className="text-sm font-semibold text-text">
                {selectedNode ? 'פרטי הטענה' : selectedEdge ? 'פרטי הקשר' : 'פרטים'}
              </h2>
              <div className="flex items-center gap-1">
                {selection && (
                  <button
                    type="button"
                    onClick={view.clearSelection}
                    className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-muted hover:bg-surface-muted hover:text-text focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    <X className="size-3.5" aria-hidden="true" />
                    ניקוי
                  </button>
                )}
                <PanelToggle label="הסתרת הפרטים" icon={PanelLeftClose} onClick={() => setDetailsOpen(false)} />
              </div>
            </div>
            <div key={selection ? `${selection.kind}:${selection.id}` : 'overview'} className="relative min-h-0 flex-1 overflow-y-auto px-4 py-4">
              {selectedNode ? (
                <NodeDetails
                  argument={selectedNode.data.argument}
                  evidence={selectedNode.data.evidence}
                  issues={selectedNode.data.issues}
                  relations={getNodeRelations(graph, selectedNode.id)}
                  converged={qbaf.converged}
                  nodesById={nodesById}
                  onSelectNode={focusNode}
                  onLocateQuote={evidenceDisplay?.canHighlight ? locateQuote : undefined}
                />
              ) : selectedEdge ? (
                <EdgeDetails edge={selectedEdge} issues={issuesForEdge(qbaf.issues, selectedEdge)} nodesById={nodesById} onSelectNode={focusNode} />
              ) : (
                <GraphOverviewDetails evaluated={evaluated} unmarkedQuoteIds={mismatchedQuoteIds} onSelectNode={focusNode} />
              )}
            </div>
          </Card>
        ) : (
          <PanelRail label="הצגת הפרטים" icon={PanelLeftOpen} onExpand={() => setDetailsOpen(true)} className="[grid-area:details]" />
        )}
      </div>
    </div>
  )
}
