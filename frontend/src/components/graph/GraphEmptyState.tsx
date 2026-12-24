import { ArrowLeft, Network } from 'lucide-react'
import { ROUTES } from '../../constants/routes'
import { useAnalysisSessionStore } from '../../stores/analysisSessionStore'
import { useReviewStore } from '../../stores/reviewStore'
import { ButtonLink } from '../common/Button'
import { Card } from '../common/Card'
import { EmptyState } from '../common/EmptyState'

/** Shown by the Graph and Summary pages while no evaluation matches the current review draft. */
export function GraphEmptyState() {
  const analysisId = useAnalysisSessionStore((state) => state.session?.id ?? null)
  const review = useReviewStore((state) => state.session)
  const hasReview = review !== null && review.analysisSessionId === analysisId
  const isOutdated = hasReview && review.evaluated !== null

  return (
    <Card>
      <EmptyState
        icon={Network}
        title={isOutdated ? 'הסקירה השתנתה מאז החישוב' : hasReview ? 'הגרף טרם חושב' : 'אין ניתוח להצגה'}
        description={
          isOutdated
            ? 'כדי לראות תוצאה שתואמת לסקירה הנוכחית יש לחשב מחדש.'
            : hasReview
              ? 'הגרף נבנה רק מטענות ומקשרים שאושרו. יש להשלים את הסקירה וללחוץ על "אישור וחישוב מחדש".'
              : 'כדי לראות תוצאות יש להעלות פסק דין, להפעיל ניתוח ולאשר את הטענות.'
        }
        action={
          <ButtonLink to={hasReview ? ROUTES.review : ROUTES.newAnalysis} icon={ArrowLeft}>
            {hasReview ? 'מעבר לסקירת הטענות' : 'מעבר לניתוח חדש'}
          </ButtonLink>
        }
      />
    </Card>
  )
}
