import type { WorkflowStep } from '../../types/workflow'
import { Card } from '../common/Card'

interface WorkflowCardProps {
  step: WorkflowStep
  stepNumber: number
}

export function WorkflowCard({ step, stepNumber }: WorkflowCardProps) {
  const { icon: Icon, title, description } = step

  return (
    <Card as="article" className="h-full p-5">
      <div className="flex items-center justify-between">
        <span className="flex size-9 items-center justify-center rounded-lg bg-accent/10 text-accent">
          <Icon className="size-4.5" aria-hidden="true" />
        </span>
        <span className="text-xs font-medium text-muted">שלב {stepNumber}</span>
      </div>
      <h3 className="mt-3 text-[0.9375rem] font-semibold text-text">{title}</h3>
      <p className="mt-1 text-sm leading-6 text-muted">{description}</p>
    </Card>
  )
}
