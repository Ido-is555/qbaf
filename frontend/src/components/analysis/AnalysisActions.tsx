import { CircleX, Info, Play, RotateCcw, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { START_BLOCKER_MESSAGES } from '../../constants/analysisConfig'
import { API_BASE_URL, EXTRACTOR_MAX_CHARS } from '../../constants/apiConfig'
import { ROUTES } from '../../constants/routes'
import { useAnalysisSessionStore } from '../../stores/analysisSessionStore'
import { useAnalysisStore } from '../../stores/analysisStore'
import { useReviewStore } from '../../stores/reviewStore'
import { getStartReadiness } from '../../utils/analysisReadiness'
import { cn } from '../../utils/cn'
import { Button } from '../common/Button'
import { Card } from '../common/Card'
import { DeleteConfirmationDialog } from '../review/DeleteConfirmationDialog'

const STATUS_MESSAGE_ID = 'start-analysis-status'
const numberFormat = new Intl.NumberFormat('he-IL')

export function AnalysisActions() {
  const navigate = useNavigate()
  const source = useAnalysisStore((state) => state.source)
  const document = useAnalysisStore((state) => state.document)
  const resetDraft = useAnalysisStore((state) => state.resetDraft)
  const analysisRunning = useAnalysisSessionStore((state) => state.session?.state.status === 'submitting')
  const startAnalysis = useAnalysisSessionStore((state) => state.startAnalysis)
  const reviewChanges = useReviewStore((state) => state.session?.changes.length ?? 0)
  const [confirmingReplace, setConfirmingReplace] = useState(false)

  const readiness = getStartReadiness({ document, apiConfigured: API_BASE_URL !== null, analysisRunning })
  const blocker = readiness.canStart ? null : readiness.blocker
  const hasDraft = document !== null || source !== 'upload'
  const text = document?.content?.format === 'txt' ? document.content.text : null
  const exceedsExtractor = text !== null && text.length > EXTRACTOR_MAX_CHARS

  const start = () => {
    setConfirmingReplace(false)
    if (!readiness.canStart || !document || text === null) return
    // The exact decoded text is sent; quote positions in the answer refer to this same string.
    if (startAnalysis({ filename: document.file.name, text }) === 'started') navigate(ROUTES.agents)
  }

  const handleStart = () => {
    if (reviewChanges > 0) setConfirmingReplace(true)
    else start()
  }

  const message = blocker ? START_BLOCKER_MESSAGES[blocker] : null
  const isError = blocker === 'invalid-document'
  const MessageIcon = isError ? CircleX : Info

  return (
    <Card as="section" aria-labelledby="analysis-actions-title" className="p-4">
      <h2 id="analysis-actions-title" className="text-base font-semibold text-text">
        הפעלת ניתוח
      </h2>

      <p
        id={STATUS_MESSAGE_ID}
        aria-live="polite"
        className={cn('mt-1.5 flex min-h-6 items-start gap-2 text-sm leading-6', isError ? 'text-danger' : 'text-muted')}
      >
        {message && (
          <>
            <MessageIcon className="mt-1 size-4 shrink-0" aria-hidden="true" />
            <span>{message}</span>
          </>
        )}
      </p>
      {readiness.canStart && exceedsExtractor && (
        <p className="mt-1 flex items-start gap-2 text-xs leading-5 text-warning">
          <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          המסמך ארוך מ־{numberFormat.format(EXTRACTOR_MAX_CHARS)} תווים. שרת הניתוח מחלץ טענות רק מהחלק הזה של הטקסט.
        </p>
      )}

      <div className="mt-3 flex gap-2">
        <Button icon={Play} onClick={handleStart} disabled={!readiness.canStart} aria-describedby={STATUS_MESSAGE_ID}>
          התחלת ניתוח
        </Button>
        <Button variant="ghost" icon={RotateCcw} onClick={resetDraft} disabled={!hasDraft}>
          איפוס
        </Button>
      </div>

      {confirmingReplace && (
        <DeleteConfirmationDialog
          title="התחלת ניתוח חדש"
          confirmLabel="התחלה ומחיקת הסקירה"
          canConfirm
          onConfirm={start}
          onClose={() => setConfirmingReplace(false)}
        >
          ניתוח חדש יחליף את הסקירה הנוכחית, ו־{numberFormat.format(reviewChanges)} פעולות הסקירה שבה יימחקו מהמסך. רק תוצאה שאושרה וחושבה מחדש נשמרת במאגר.
        </DeleteConfirmationDialog>
      )}
    </Card>
  )
}
