import type { WorkflowStep } from '../../types/workflow'
import { SectionHeader } from '../common/SectionHeader'
import { WorkflowCard } from './WorkflowCard'

interface WorkflowOverviewProps {
  steps: WorkflowStep[]
}

export function WorkflowOverview({ steps }: WorkflowOverviewProps) {
  return (
    <section aria-labelledby="workflow-title">
      <SectionHeader
        id="workflow-title"
        title="תהליך הניתוח"
        description="מפסק הדין ועד למפת טיעונים, בשלושה שלבים."
      />
      <ol className="grid gap-4 md:grid-cols-3">
        {steps.map((step, index) => (
          <li key={step.id}>
            <WorkflowCard step={step} stepNumber={index + 1} />
          </li>
        ))}
      </ol>
    </section>
  )
}
