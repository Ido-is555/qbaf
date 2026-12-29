import { CircleCheck, Clock, CloudUpload, Database, LoaderCircle, RotateCcw, Search } from 'lucide-react'
import { useState } from 'react'
import { useDocumentUpload } from '../../hooks/useDocumentUpload'
import { useRemoteList } from '../../hooks/useRemoteList'
import { toRequestFailure } from '../../services/apiClient'
import { getCaseText, listCases } from '../../services/libraryApi'
import { useAnalysisStore } from '../../stores/analysisStore'
import type { CaseRecord } from '../../types/library'
import { cn } from '../../utils/cn'
import { Button } from '../common/Button'
import { EmptyState } from '../common/EmptyState'
import { StatusBadge } from '../common/StatusBadge'

interface DatasetSelectorProps {
  onSwitchToUpload: () => void
}

const numberFormat = new Intl.NumberFormat('he-IL')

/**
 * Selecting a judgment from the local database. Every ruling is listed, but only those the server
 * reports as approved can be chosen; the others say what approval is missing.
 */
export function DatasetSelector({ onSwitchToUpload }: DatasetSelectorProps) {
  const { state, reload } = useRemoteList(listCases)
  const { selectFile } = useDocumentUpload()
  const selectedName = useAnalysisStore((store) => store.document?.file.name ?? null)
  const [query, setQuery] = useState('')
  const [loadingId, setLoadingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const choose = async (record: CaseRecord) => {
    setLoadingId(record.id)
    setError(null)
    try {
      const { filename, text } = await getCaseText(record.id)
      await selectFile(new File([text], filename, { type: 'text/plain' }))
    } catch (failure) {
      setError(toRequestFailure(failure).message)
    } finally {
      setLoadingId(null)
    }
  }

  if (state.status === 'loading') {
    return <p role="status" className="rounded-lg bg-background px-4 py-8 text-center text-sm text-muted">טוען את המאגר…</p>
  }

  if (state.status === 'failed' || state.items.length === 0) {
    const failed = state.status === 'failed'
    return (
      <div className="rounded-lg border border-dashed border-border bg-background">
        <EmptyState
          icon={Database}
          title={failed ? 'לא ניתן לטעון את המאגר' : 'המאגר ריק'}
          description={failed ? state.failure.message : 'עדיין לא נטענו פסקי דין למסד הנתונים.'}
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button size="sm" variant="secondary" icon={RotateCcw} onClick={reload}>
                ניסיון חוזר
              </Button>
              <Button size="sm" variant="ghost" icon={CloudUpload} onClick={onSwitchToUpload}>
                מעבר להעלאת קובץ
              </Button>
            </div>
          }
        />
      </div>
    )
  }

  const approved = state.items.filter((record) => record.can_analyze).length
  const term = query.trim().toLowerCase()
  const visible = state.items.filter((record) => `${record.id} ${record.case_number}`.toLowerCase().includes(term))

  return (
    <div>
      <p className="text-sm text-muted">
        {numberFormat.format(state.items.length)} פסקי דין במאגר, {approved === 0 ? 'ואף אחד מהם עדיין לא אושר לניתוח' : approved === 1 ? 'ואחד מהם מאושר לניתוח' : `${numberFormat.format(approved)} מאושרים לניתוח`}.
      </p>
      <label className="relative mt-3 block">
        <span className="sr-only">חיפוש לפי מספר תיק</span>
        <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="חיפוש לפי מספר תיק"
          className="h-9 w-full rounded-lg border border-border bg-surface ps-9 pe-3 text-sm text-text placeholder:text-muted focus-visible:outline-2 focus-visible:outline-accent"
        />
      </label>

      {error && (
        <p role="alert" className="mt-2 rounded-md bg-danger/5 px-2.5 py-2 text-xs leading-5 text-danger">
          {error}
        </p>
      )}

      <ul className="mt-3 max-h-96 divide-y divide-border overflow-y-auto rounded-lg border border-border" aria-label="פסקי דין במאגר">
        {visible.map((record) => (
          <CaseRow
            key={record.id}
            record={record}
            selected={selectedName === `${record.id}.txt`}
            loading={loadingId === record.id}
            disabled={loadingId !== null}
            onChoose={() => void choose(record)}
          />
        ))}
        {visible.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted">לא נמצא תיק מתאים.</li>}
      </ul>
    </div>
  )
}

interface CaseRowProps {
  record: CaseRecord
  selected: boolean
  loading: boolean
  disabled: boolean
  onChoose: () => void
}

function CaseRow({ record, selected, loading, disabled, onChoose }: CaseRowProps) {
  return (
    <li className={cn('px-3 py-2.5', selected && 'bg-accent/5')}>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-text">
            תיק <bdi dir="ltr">{record.case_number}</bdi>
          </p>
          <p className="mt-0.5 text-xs text-muted">
            <bdi dir="ltr">{record.id}</bdi> · {numberFormat.format(record.full_chars)} תווים
            {record.analyses > 0 && ` · ${record.analyses === 1 ? 'ניתוח שמור אחד' : `${numberFormat.format(record.analyses)} ניתוחים שמורים`}`}
          </p>
        </div>
        {record.can_analyze ? (
          <Button size="sm" variant="secondary" icon={loading ? LoaderCircle : selected ? CircleCheck : undefined} disabled={disabled} aria-pressed={selected} onClick={onChoose}>
            {loading ? 'טוען' : selected ? 'נבחר' : 'בחירה'}
          </Button>
        ) : (
          <StatusBadge icon={Clock} tone="neutral" label={record.review_status === 'hold' ? 'בהשהיה' : 'ממתין לאישור'} />
        )}
      </div>
      {!record.can_analyze && record.reason && <p className="mt-1 text-xs leading-5 text-muted">{record.reason}</p>}
    </li>
  )
}
