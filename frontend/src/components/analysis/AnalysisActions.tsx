import { CircleX, Info, Play, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { START_BLOCKER_MESSAGES } from '../../constants/analysisConfig'
import {
  ANALYSIS_BACKEND_AVAILABLE,
  AnalysisBackendUnavailableError,
  startAnalysis,
} from '../../services/analysisService'
import { useAnalysisStore } from '../../stores/analysisStore'
import { getStartReadiness } from '../../utils/analysisReadiness'
import { cn } from '../../utils/cn'
import { Button } from '../common/Button'
import { Card } from '../common/Card'

const STATUS_MESSAGE_ID = 'start-analysis-status'

export function AnalysisActions() {
  const source = useAnalysisStore((state) => state.source)
  const document = useAnalysisStore((state) => state.document)
  const resetDraft = useAnalysisStore((state) => state.resetDraft)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const readiness = getStartReadiness({
    source,
    document,
    backendAvailable: ANALYSIS_BACKEND_AVAILABLE,
  })
  const blocker = readiness.canStart ? null : readiness.blocker
  const hasDraft = document !== null || source !== 'upload'

  const handleStart = async () => {
    if (!readiness.canStart || !document?.format) return
    setIsSubmitting(true)
    setSubmitError(null)
    try {
      await startAnalysis({ file: document.file, format: document.format })
    } catch (error) {
      setSubmitError(
        error instanceof AnalysisBackendUnavailableError
          ? START_BLOCKER_MESSAGES['backend-unavailable']
          : 'הפעלת הניתוח נכשלה. נסו שוב.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const message = submitError ?? (blocker ? START_BLOCKER_MESSAGES[blocker] : null)
  const isError = submitError !== null || blocker === 'invalid-document'
  const MessageIcon = isError ? CircleX : Info

  return (
    <Card as="section" aria-labelledby="analysis-actions-title" className="p-4">
      <h2 id="analysis-actions-title" className="text-base font-semibold text-text">
        הפעלת ניתוח
      </h2>

      <p
        id={STATUS_MESSAGE_ID}
        aria-live="polite"
        className={cn(
          'mt-1.5 flex min-h-6 items-start gap-2 text-sm leading-6',
          isError ? 'text-danger' : 'text-muted',
        )}
      >
        {message && (
          <>
            <MessageIcon className="mt-1 size-4 shrink-0" aria-hidden="true" />
            <span>{message}</span>
          </>
        )}
      </p>

      <div className="mt-3 flex gap-2">
        <Button
          icon={Play}
          onClick={handleStart}
          disabled={!readiness.canStart || isSubmitting}
          aria-describedby={STATUS_MESSAGE_ID}
        >
          התחלת ניתוח
        </Button>
        <Button variant="ghost" icon={RotateCcw} onClick={resetDraft} disabled={!hasDraft}>
          איפוס
        </Button>
      </div>
    </Card>
  )
}
