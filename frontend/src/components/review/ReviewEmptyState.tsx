import { ArrowLeft, CircleX, FileClock, ListChecks, LoaderCircle, PackageOpen, type LucideIcon } from 'lucide-react'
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

const IN_PROGRESS_DESCRIPTION: Record<Extract<UnavailableState, { kind: 'in-progress' }>['status'], string> = {
  waiting: 'הניתוח התקבל בשרת וממתין לעדכון ראשון על מצב הביצוע.',
  queued: 'הניתוח ממתין בתור לביצוע.',
  running: 'סוכני ה-AI עדיין מנתחים את המסמך. הסקירה תתאפשר לאחר שתוצאות החילוץ יתקבלו מהשרת.',
  unknown: 'השרת דיווח על מצב ניתוח שאינו מוכר. הסקירה תתאפשר לאחר שתוצאות החילוץ יתקבלו מהשרת.',
}

function contentFor(state: UnavailableState): Content {
  switch (state.kind) {
    case 'no-analysis':
      return { icon: ListChecks, title: 'אין ניתוח לסקירה', description: 'כדי לסקור טענות, ראיות וקשרים יש לבחור פסק דין ולהפעיל ניתוח.', action: TO_NEW_ANALYSIS }
    case 'not-started':
      return { icon: FileClock, title: 'הניתוח טרם התחיל', description: 'נבחר מסמך במחשב זה, אך הוא טרם נשלח לניתוח. פריטים לסקירה יופיעו לאחר שהניתוח יושלם בשרת.', action: { to: ROUTES.newAnalysis, label: 'חזרה לניתוח חדש' } }
    case 'in-progress':
      return { icon: LoaderCircle, title: 'הניתוח עדיין מתבצע', description: IN_PROGRESS_DESCRIPTION[state.status], action: TO_AGENTS }
    case 'failed':
      return { icon: CircleX, title: 'הניתוח נכשל', description: "לא התקבלו תוצאות לסקירה. פרטי הכשל מוצגים במרכז האייג'נטים.", action: TO_AGENTS }
    case 'results-unavailable':
      return { icon: PackageOpen, title: 'תוצאות החילוץ טרם התקבלו', description: 'הניתוח הושלם, אך תוצאות לסקירה טרם התקבלו מהשרת. השלמת הביצוע אינה מבטיחה שהתוצאות זמינות.', action: TO_AGENTS }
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
