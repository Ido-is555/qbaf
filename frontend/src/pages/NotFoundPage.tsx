import { ArrowLeft, SearchX } from 'lucide-react'
import { ButtonLink } from '../components/common/Button'
import { Card } from '../components/common/Card'
import { EmptyState } from '../components/common/EmptyState'
import { ROUTES } from '../constants/routes'

export function NotFoundPage() {
  return (
    <Card>
      <EmptyState
        icon={SearchX}
        title="הדף המבוקש לא נמצא"
        description="ייתכן שהכתובת שגויה או שהדף הוסר."
        action={
          <ButtonLink to={ROUTES.home} icon={ArrowLeft}>
            חזרה לסקירה הכללית
          </ButtonLink>
        }
      />
    </Card>
  )
}
