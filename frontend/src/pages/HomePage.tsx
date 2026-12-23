import { AnalysisHero } from '../components/dashboard/AnalysisHero'
import { RecentAnalyses } from '../components/dashboard/RecentAnalyses'
import { WorkflowOverview } from '../components/dashboard/WorkflowOverview'
import { WORKFLOW_STEPS } from '../constants/workflow'

export function HomePage() {
  return (
    <div className="space-y-6">
      <AnalysisHero />
      <WorkflowOverview steps={WORKFLOW_STEPS} />
      <RecentAnalyses />
    </div>
  )
}
