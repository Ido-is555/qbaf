import { Network } from 'lucide-react'
import { ButtonLink } from '../components/common/Button'
import { ConvergenceAlert } from '../components/graph/ConvergenceAlert'
import { GraphEmptyState } from '../components/graph/GraphEmptyState'
import { AttentionList } from '../components/summary/AttentionList'
import { GraphFacts } from '../components/summary/GraphFacts'
import { InfluenceList } from '../components/summary/InfluenceList'
import { LeaningCard } from '../components/summary/LeaningCard'
import { ROUTES } from '../constants/routes'
import { useEvaluatedAnalysis } from '../hooks/useEvaluatedAnalysis'

export function SummaryPage() {
  const analysis = useEvaluatedAnalysis()
  if (!analysis) return <GraphEmptyState />

  const { qbaf, summary, filename } = analysis
  const claims = new Map(qbaf.nodes.map((node) => [node.id, node]))
  const root = claims.get(summary.root_id)
  if (!root) return <GraphEmptyState />

  return (
    <div className="@container space-y-4">
      {!summary.converged && <ConvergenceAlert />}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          <bdi className="font-medium text-text">{filename}</bdi>
        </p>
        <ButtonLink to={ROUTES.graph} variant="secondary" icon={Network}>
          למפת הטיעונים
        </ButtonLink>
      </div>

      <LeaningCard summary={summary} root={root} />
      <div className="grid items-start gap-4 @min-[56rem]:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <InfluenceList summary={summary} claims={claims} />
        <AttentionList summary={summary} claims={claims} />
      </div>
      <GraphFacts summary={summary} />
    </div>
  )
}
