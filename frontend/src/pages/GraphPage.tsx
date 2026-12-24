import { ArrowLeft, Maximize, Minimize } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button, ButtonLink } from '../components/common/Button'
import { Card } from '../components/common/Card'
import { ArgumentMap } from '../components/graph/ArgumentMap'
import { ClaimDetails } from '../components/graph/ClaimDetails'
import { ConvergenceAlert } from '../components/graph/ConvergenceAlert'
import { GraphEmptyState } from '../components/graph/GraphEmptyState'
import { GraphLegend } from '../components/graph/GraphLegend'
import { IsolatedClaims } from '../components/graph/IsolatedClaims'
import { ROUTES } from '../constants/routes'
import { useEvaluatedAnalysis } from '../hooks/useEvaluatedAnalysis'
import { useFullscreen } from '../hooks/useFullscreen'
import type { EvaluatedAnalysis } from '../utils/evaluatedSelectors'
import { formatStrength } from '../utils/graphFormat'
import { layoutGraph } from '../utils/graphLayout'

export function GraphPage() {
  const analysis = useEvaluatedAnalysis()
  if (!analysis) return <GraphEmptyState />
  return <GraphView analysis={analysis} />
}

function GraphView({ analysis }: { analysis: EvaluatedAnalysis }) {
  const { qbaf, summary } = analysis
  // The Summary page links to a claim with ?claim=<id>.
  const [params] = useSearchParams()
  const [selectedId, setSelectedId] = useState<string | null>(params.get('claim'))
  const { ref, isFullscreen, isSupported, toggle } = useFullscreen<HTMLDivElement>()
  const layout = useMemo(() => layoutGraph(qbaf.nodes, qbaf.edges), [qbaf])

  return (
    <div className="@container space-y-4">
      {!summary.converged && <ConvergenceAlert />}

      <Card className="overflow-hidden">
        <div ref={ref} className="@container flex flex-col bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-border px-4 py-3">
            <p className="text-sm text-text">
              <span className="text-lg font-semibold">{summary.leaning_he}</span>
              <span className="ms-3 text-muted">
                עוצמת הטענה המרכזית <span className="font-semibold text-text tabular-nums">{formatStrength(summary.root_strength)}</span>
              </span>
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {isSupported && (
                <Button variant="secondary" icon={isFullscreen ? Minimize : Maximize} onClick={toggle}>
                  {isFullscreen ? 'יציאה ממסך מלא' : 'מסך מלא'}
                </Button>
              )}
              <ButtonLink to={ROUTES.summary} icon={ArrowLeft}>
                לסיכום
              </ButtonLink>
            </div>
          </div>

          <div className={isFullscreen ? 'grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_22rem]' : 'grid @min-[58rem]:grid-cols-[minmax(0,1fr)_20rem]'}>
            <section aria-label="מפת הטיעונים" className={isFullscreen ? 'min-h-0' : 'h-[max(26rem,calc(100dvh-20rem))]'}>
              <ArgumentMap key={analysis.analysisSessionId} qbaf={qbaf} layout={layout} selectedId={selectedId} onSelect={setSelectedId} />
            </section>
            <section
              aria-label="פרטי הטענה"
              className={
                isFullscreen
                  ? 'overflow-y-auto border-s border-border'
                  : 'border-t border-border @min-[58rem]:h-[max(26rem,calc(100dvh-20rem))] @min-[58rem]:overflow-y-auto @min-[58rem]:border-s @min-[58rem]:border-t-0'
              }
            >
              <ClaimDetails qbaf={qbaf} summary={summary} selectedId={selectedId} onSelect={setSelectedId} />
            </section>
          </div>

          <div className="border-t border-border px-4 py-2.5">
            <GraphLegend />
          </div>
        </div>
      </Card>

      <IsolatedClaims claims={layout.isolated} selectedId={selectedId} onSelect={setSelectedId} />
    </div>
  )
}
