import { ArrowLeft, CircleX, FileClock, ListChecks, LoaderCircle, OctagonX, type LucideIcon } from 'lucide-react'
import { ROUTES } from '../../constants/routes'
import type { ReviewPageState } from '../../types/review'
import { ButtonLink } from '../common/Button'
import { Card } from '../common/Card'
import { EmptyState } from '../common/EmptyState'

type UnavailableState = Exclude<ReviewPageState, { kind: 'ready' }>

interface Content {
  icon: LucideIcon
  title: string
  description: string
  action: { to: string; label: string }
}

const TO_NEW_ANALYSIS = { to: ROUTES.newAnalysis, label: 'מעבר לניתוח חדש' }
const TO_AGENTS = { to: ROUTES.agents, label: "מעבר למרכז האייג'נטים" }

function contentFor(state: UnavailableState): Content {
  switch (state.kind) {
    case 'no-analysis':
      return { icon: ListChecks, title: 'אין ניתוח לסקירה', description: 'כדי לסקור טענות וקשרים יש לבחור פסק דין ולהפעיל ניתוח.', action: TO_NEW_ANALYSIS }
    case 'not-started':
      return { icon: FileClock, title: 'הניתוח טרם התחיל', description: 'נבחר מסמך במחשב זה, אך הוא טרם נשלח לניתוח.', action: { to: ROUTES.newAnalysis, label: 'חזרה לניתוח חדש' } }
    case 'analyzing':
      return { icon: LoaderCircle, title: 'הניתוח מתבצע', description: 'השרת מנתח את המסמך. הסקירה תתאפשר כשתתקבל תשובה.', action: TO_AGENTS }
    case 'analysis-failed':
      return { icon: CircleX, title: 'הניתוח נכשל', description: `לא התקבלו תוצאות לסקירה. ${state.failure.message}`, action: TO_AGENTS }
    case 'analysis-cancelled':
      return { icon: OctagonX, title: 'הניתוח בוטל', description: 'הבקשה בוטלה לפני שהתקבלה תשובה. ניתן לשלוח אותה שוב ממרכז האייג׳נטים.', action: TO_AGENTS }
  }
}

/** Every state in which there is nothing to review yet, with the way forward. */
export function ReviewEmptyState({ state }: { state: UnavailableState }) {
  const { icon, title, description, action } = contentFor(state)
  return (
    <Card>
      <EmptyState
        icon={icon}
        title={title}
        description={description}
        action={
          <ButtonLink to={action.to} icon={ArrowLeft}>
            {action.label}
          </ButtonLink>
        }
      />
    </Card>
  )
}
