import { useId, useState } from 'react'
import { FIELD_ERROR_CLASSES, LABEL_CLASSES, TEXTAREA_CLASSES } from '../../constants/formStyles'
import type { ReviewedClaim } from '../../types/review'
import type { EvidenceFields } from '../../utils/reviewChanges'
import { EditorFrame } from './EditorFrame'
import { PartySelect } from './PartySelect'
import { ItemId } from './ReviewBadges'

interface EvidenceEditorProps {
  initial?: EvidenceFields
  wasApproved?: boolean
  claims: ReviewedClaim[]
  onSave: (fields: EvidenceFields) => void
  onCancel: () => void
}

/**
 * Edits an evidence record's description, party and claim associations. Its quote and source
 * reference come from the extraction only and are not editable: nothing is invented here.
 */
export function EvidenceEditor({ initial, wasApproved = false, claims, onSave, onCancel }: EvidenceEditorProps) {
  const id = useId()
  const [description, setDescription] = useState(initial?.description ?? '')
  const [party, setParty] = useState(initial?.party ?? 'unknown')
  const [claimIds, setClaimIds] = useState<string[]>(initial?.claimIds ?? [])
  const [showError, setShowError] = useState(false)
  const missing = !description.trim()

  const known = new Set(claims.map((claim) => claim.id))
  const danglingIds = claimIds.filter((claimId) => !known.has(claimId))

  const toggle = (claimId: string, checked: boolean) =>
    setClaimIds((current) => (checked ? [...current, claimId] : current.filter((value) => value !== claimId)))

  const submit = () => {
    if (missing) return setShowError(true)
    onSave({ description: description.trim(), party, claimIds })
  }

  return (
    <EditorFrame
      title={initial ? 'עריכת ראייה' : 'ראייה חדשה'}
      onSubmit={submit}
      onCancel={onCancel}
      saveLabel={initial ? 'שמירת השינויים' : 'הוספה'}
      note={wasApproved ? 'הראייה אושרה בעבר. לאחר שמירת שינוי היא תחזור לסטטוס "ממתין לסקירה".' : undefined}
    >
      <div>
        <label htmlFor={`${id}-description`} className={LABEL_CLASSES}>
          תיאור הראייה
        </label>
        <textarea
          id={`${id}-description`}
          dir="auto"
          autoFocus
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          aria-invalid={showError && missing}
          aria-describedby={showError && missing ? `${id}-error` : undefined}
          className={TEXTAREA_CLASSES}
        />
        {showError && missing && (
          <p id={`${id}-error`} className={FIELD_ERROR_CLASSES}>
            יש להזין תיאור לראייה.
          </p>
        )}
        {!initial && <p className="mt-1 text-xs text-muted">לראייה שנוספה ידנית אין ציטוט או הפניה למסמך המקורי.</p>}
      </div>
      <PartySelect id={`${id}-party`} value={party} onChange={setParty} />
      <fieldset>
        <legend className={LABEL_CLASSES}>טענות משויכות</legend>
        {claims.length === 0 && danglingIds.length === 0 ? (
          <p className="text-xs text-muted">אין טענות בניתוח זה.</p>
        ) : (
          <ul className="max-h-44 space-y-1 overflow-y-auto rounded-lg border border-border bg-surface p-2">
            {claims.map((claim, index) => {
              const checked = claimIds.includes(claim.id)
              const rejected = claim.reviewStatus === 'rejected'
              return (
                <li key={`${claim.id}-${index}`}>
                  <label className="flex cursor-pointer items-start gap-2 rounded px-1 py-0.5 text-sm hover:bg-surface-muted">
                    <input
                      type="checkbox"
                      checked={checked}
                      // A rejected claim can be disassociated but not newly associated.
                      disabled={rejected && !checked}
                      onChange={(event) => toggle(claim.id, event.target.checked)}
                      className="mt-1 size-4 shrink-0 accent-accent"
                    />
                    <span className="min-w-0">
                      <ItemId id={claim.id} />{' '}
                      <span dir="auto" className="line-clamp-2 break-words">
                        {claim.text || 'ללא נוסח'}
                      </span>
                      {rejected && <span className="text-xs text-danger"> (נדחתה)</span>}
                    </span>
                  </label>
                </li>
              )
            })}
            {danglingIds.map((claimId) => (
              <li key={`missing-${claimId}`}>
                <label className="flex cursor-pointer items-start gap-2 rounded px-1 py-0.5 text-sm hover:bg-surface-muted">
                  <input type="checkbox" checked onChange={() => toggle(claimId, false)} className="mt-1 size-4 shrink-0 accent-accent" />
                  <span>
                    <ItemId id={claimId} /> <span className="text-xs text-danger">טענה שאינה קיימת בניתוח זה</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </fieldset>
    </EditorFrame>
  )
}
