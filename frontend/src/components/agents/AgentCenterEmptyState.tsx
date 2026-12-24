import { ArrowLeft, Bot } from 'lucide-react'
import { ROUTES } from '../../constants/routes'
import { ButtonLink } from '../common/Button'
import { Card } from '../common/Card'
import { EmptyState } from '../common/EmptyState'

/** Shown when there is neither a selected document nor a submitted analysis. */
export function AgentCenterEmptyState() {
  return (
    <Card>
      <EmptyState
        icon={Bot}
        title="אין ניתוח פעיל"
        description="כדי לעקוב אחר פעולת סוכני ה-AI, יש לבחור פסק דין ולהפעיל ניתוח."
        action={
          <ButtonLink to={ROUTES.newAnalysis} icon={ArrowLeft}>
            מעבר לניתוח חדש
          </ButtonLink>
        }
      />
    </Card>
  )
}
