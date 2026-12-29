import { ArrowLeft, CircleCheck, Clock, DatabaseZap, FolderOpen, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ROUTES } from '../../constants/routes'
import { useRemoteList } from '../../hooks/useRemoteList'
import { toRequestFailure } from '../../services/apiClient'
import { getSavedAnalysis, listAnalyses } from '../../services/libraryApi'
import { useAnalysisSessionStore } from '../../stores/analysisSessionStore'
import { useReviewStore } from '../../stores/reviewStore'
import type { SavedAnalysis } from '../../types/library'
import { formatTimestamp } from '../../utils/formatTime'
import { Button } from '../common/Button'
import { Card } from '../common/Card'
import { EmptyState } from '../common/EmptyState'
import { SectionHeader } from '../common/SectionHeader'
import { StatusBadge } from '../common/StatusBadge'
import { DeleteConfirmationDialog } from '../review/DeleteConfirmationDialog'

const numberFormat = new Intl.NumberFormat('he-IL')
const strengthFormat = new Intl.NumberFormat('he-IL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** Analyses saved in the local database, newest first. Opening one continues from where it was saved. */
export function RecentAnalyses() {
  const navigate = useNavigate()
  const { state, reload } = useRemoteList(listAnalyses)
  const openSaved = useAnalysisSessionStore((store) => store.openSaved)
  const analysisRunning = useAnalysisSessionStore((store) => store.session?.state.status === 'submitting')
  const unsavedChanges = useReviewStore((store) =>
    store.session ? store.session.changes.length - (store.session.evaluated?.draftRevision ?? 0) : 0,
  )
  const [openingId, setOpeningId] = useState<string | null>(null)
  const [confirming, setConfirming] = useState<SavedAnalysis | null>(null)
  const [error, setError] = useState<string | null>(null)

  const open = async (saved: SavedAnalysis) => {
    setConfirming(null)
    setOpeningId(saved.id)
    setError(null)
    try {
      const analysis = await getSavedAnalysis(saved.id)
      if (openSaved(analysis) === 'started') navigate(analysis.reviewedAt ? ROUTES.graph : ROUTES.review)
    } catch (failure) {
      setError(toRequestFailure(failure).message)
    } finally {
      setOpeningId(null)
    }
  }

  return (
    <section aria-labelledby="recent-analyses-title">
      <SectionHeader id="recent-analyses-title" title="ניתוחים אחרונים" />
      <Card>
        {state.status === 'loading' && (
          <p role="status" className="px-6 py-8 text-center text-sm text-muted">
            טוען ניתוחים שמורים…
          </p>
        )}
        {state.status === 'failed' && (
          <EmptyState
            icon={DatabaseZap}
            title="לא ניתן לטעון את הניתוחים השמורים"
            description={state.failure.message}
            action={
              <Button size="sm" variant="secondary" icon={RotateCcw} onClick={reload}>
                ניסיון חוזר
              </Button>
            }
          />
        )}
        {state.status === 'ready' && state.items.length === 0 && (
          <EmptyState icon={FolderOpen} title="עדיין אין ניתוחים" description="כל ניתוח שיסתיים יישמר במאגר המקומי ויופיע כאן." />
        )}
        {error && (
          <p role="alert" className="border-b border-border bg-danger/5 px-4 py-2 text-sm text-danger">
            {error}
          </p>
        )}
        {state.status === 'ready' && state.items.length > 0 && (
          <ul className="divide-y divide-border">
            {state.items.map((saved) => (
              <li key={saved.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-text">
                    {saved.case_number ? (
                      <>
                        תיק <bdi dir="ltr">{saved.case_number}</bdi>
                      </>
                    ) : (
                      <bdi>{saved.filename}</bdi>
                    )}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">
                    {numberFormat.format(saved.claims)} טענות · {numberFormat.format(saved.relations)} קשרים · נשמר{' '}
                    <time dateTime={saved.reviewed_at ?? saved.created_at}>{formatTimestamp(saved.reviewed_at ?? saved.created_at)}</time>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {saved.root_strength !== null && (
                    <span className="text-xs text-muted">
                      {saved.leaning_he} ({strengthFormat.format(saved.root_strength)})
                    </span>
                  )}
                  <StatusBadge
                    icon={saved.reviewed_at ? CircleCheck : Clock}
                    tone={saved.reviewed_at ? 'success' : 'neutral'}
                    label={saved.reviewed_at ? 'נסקר' : 'ממתין לסקירה'}
                  />
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={ArrowLeft}
                    disabled={openingId !== null || analysisRunning}
                    onClick={() => (unsavedChanges > 0 ? setConfirming(saved) : void open(saved))}
                  >
                    {openingId === saved.id ? 'פותח…' : 'פתיחה'}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {confirming && (
        <DeleteConfirmationDialog
          title="פתיחת ניתוח שמור"
          confirmLabel="פתיחה ומחיקת השינויים"
          canConfirm
          onConfirm={() => void open(confirming)}
          onClose={() => setConfirming(null)}
        >
          בסקירה הנוכחית יש {numberFormat.format(unsavedChanges)} שינויים שטרם נשמרו. פתיחת ניתוח אחר תמחק אותם.
        </DeleteConfirmationDialog>
      )}
    </section>
  )
}
