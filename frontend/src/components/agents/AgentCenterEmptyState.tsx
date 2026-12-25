import { ArrowLeft, Bot } from 'lucide-react'
import { ROUTES } from '../../constants/routes'
import { ButtonLink } from '../common/Button'
import { Card } from '../common/Card'
import { EmptyState } from '../common/EmptyState'

/** Shown when there is neither a selected document nor an analysis run. */
export function AgentCenterEmptyState() {
  return (
    <Card>
      <EmptyState
        icon={Bot}
        title="אין ניתוח פעיל"
        description="כדי להפעיל ניתוח יש לבחור פסק דין בקובץ טקסט."
        action={
          <ButtonLink to={ROUTES.newAnalysis} icon={ArrowLeft}>
            מעבר לניתוח חדש
          </ButtonLink>
        }
      />
    </Card>
  )
}
