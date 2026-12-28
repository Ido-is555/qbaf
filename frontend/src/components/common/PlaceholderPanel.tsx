import { Construction } from 'lucide-react'
import { Card } from './Card'
import { EmptyState } from './EmptyState'

interface PlaceholderPanelProps {
  /** What this page will offer once implemented. */
  description: string
}

/** Clearly labeled placeholder for pages that are not implemented yet. */
export function PlaceholderPanel({ description }: PlaceholderPanelProps) {
  return (
    <Card>
      <EmptyState icon={Construction} title="עמוד זה נמצא בפיתוח" description={description} />
    </Card>
  )
}
