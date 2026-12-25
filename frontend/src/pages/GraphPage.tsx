import { LoaderCircle } from 'lucide-react'
import { lazy, Suspense } from 'react'
import { Card } from '../components/common/Card'
import { GraphEmptyState } from '../components/graph/GraphEmptyState'
import { GraphSummaryBar } from '../components/graph/GraphSummaryBar'
import { useGraphPage } from '../hooks/useGraphPage'

// React Flow and Dagre are loaded only when a graph is shown.
const GraphWorkspace = lazy(() => import('../components/graph/GraphWorkspace').then((module) => ({ default: module.GraphWorkspace })))

export function GraphPage() {
  const state = useGraphPage()
  if (state.kind !== 'ready') return <GraphEmptyState state={state} />
  const { evaluated } = state

  return (
    // On desktop the page fills the height below the header (layouts/MainLayout.tsx); the workspace takes what the summary leaves.
    <div className="flex flex-col gap-3 lg:min-h-[30rem] lg:flex-1">
      <GraphSummaryBar evaluated={evaluated} />
      <Suspense
        fallback={
          <Card className="flex h-[28rem] flex-1 items-center justify-center gap-2 text-sm text-muted">
            <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
            טוען את מפת הטיעונים…
          </Card>
        }
      >
        {/* A new evaluated result starts a fresh view: layout, positions and selection. */}
        <GraphWorkspace key={`${evaluated.analysisSessionId}:${evaluated.receivedAt}`} evaluated={evaluated} />
      </Suspense>
    </div>
  )
}
