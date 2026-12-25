import { ArrowLeft, Calculator, CircleX, FileClock, History, LoaderCircle, Network, OctagonX, type LucideIcon } from 'lucide-react'
import { ROUTES } from '../../constants/routes'
import type { GraphPageState } from '../../utils/evaluatedSelectors'
import { ButtonLink } from '../common/Button'
import { Card } from '../common/Card'
import { EmptyState } from '../common/EmptyState'

type UnavailableState = Exclude<GraphPageState, { kind: 'ready' }>

interface Content {
  icon: LucideIcon
  title: string
  description: string
  action: { to: string; label: string }
}

const TO_REVIEW = { to: ROUTES.review, label: 'מעבר לסקירת טענות' }
const TO_AGENTS = { to: ROUTES.agents, label: "מעבר למרכז האייג'נטים" }

function contentFor(state: UnavailableState): Content {
  switch (state.kind) {
    case 'no-analysis':
      return { icon: Network, title: 'אין עדיין מפת טיעונים', description: 'המפה נבנית מתוצאת החישוב לאחר ניתוח פסק דין וסקירת הטענות.', action: { to: ROUTES.newAnalysis, label: 'מעבר לניתוח חדש' } }
    case 'not-started':
      return { icon: FileClock, title: 'הניתוח טרם התחיל', description: 'נבחר מסמך במחשב זה, אך הוא טרם נשלח לניתוח.', action: { to: ROUTES.newAnalysis, label: 'חזרה לניתוח חדש' } }
    case 'analyzing':
      return { icon: LoaderCircle, title: 'הניתוח מתבצע', description: 'השרת מנתח את המסמך. לאחר מכן יש לסקור את הטענות ולאשר את החישוב.', action: TO_AGENTS }
    case 'analysis-failed':
      return { icon: CircleX, title: 'הניתוח נכשל', description: `אין תוצאה להצגה. ${state.failure.message}`, action: TO_AGENTS }
    case 'analysis-cancelled':
      return { icon: OctagonX, title: 'הניתוח בוטל', description: 'הבקשה בוטלה לפני שהתקבלה תשובה.', action: TO_AGENTS }
    case 'not-evaluated':
      return { icon: Calculator, title: 'הסקירה טרם אושרה', description: 'המפה מציגה רק את תוצאת "אישור וחישוב מחדש" של הסקירה. יש להשלים את הסקירה ולאשר את החישוב.', action: TO_REVIEW }
    case 'evaluating':
      return { icon: LoaderCircle, title: 'החישוב מתבצע', description: 'השרת מחשב את הגרף המאושר. המפה תוצג כשתתקבל תשובה.', action: TO_REVIEW }
    case 'stale':
      return { icon: History, title: 'הסקירה השתנתה מאז החישוב', description: 'התוצאה הקודמת חושבה לטיוטה אחרת ולכן אינה מוצגת. יש לאשר ולחשב מחדש בעמוד הסקירה.', action: TO_REVIEW }
  }
}

/** Every state in which there is no current evaluated graph, with the step that is missing. */
export function GraphEmptyState({ state }: { state: UnavailableState }) {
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
