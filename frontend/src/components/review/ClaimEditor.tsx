import { useId, useState } from 'react'
import { FIELD_ERROR_CLASSES, LABEL_CLASSES, TEXTAREA_CLASSES } from '../../constants/formStyles'
import type { Side } from '../../types/qbaf'
import type { ClaimFields } from '../../utils/reviewChanges'
import { EditorFrame } from './EditorFrame'
import { SideSelect } from './SideSelect'

interface ClaimEditorProps {
  /** Current values; omitted when adding a claim. */
  initial?: ClaimFields
  wasApproved?: boolean
  onSave: (fields: ClaimFields) => void
  onCancel: () => void
}

/**
 * Edits a claim's wording and side. A new claim may also get a quote; an existing claim's quote is
 * edited in the evidence view. The claim id never changes.
 */
export function ClaimEditor({ initial, wasApproved = false, onSave, onCancel }: ClaimEditorProps) {
  const id = useId()
  const [text, setText] = useState(initial?.claim_he ?? '')
  const [side, setSide] = useState<Side>(initial?.side ?? 'unknown')
  const [quote, setQuote] = useState(initial?.quote_he ?? '')
  const [showError, setShowError] = useState(false)
  const missingText = !text.trim()

  const submit = () => {
    if (missingText) return setShowError(true)
    // A quote is kept exactly as typed: it must match the document character for character.
    onSave({ claim_he: text.trim(), side, quote_he: initial ? initial.quote_he : quote })
  }

  return (
    <EditorFrame
      title={initial ? 'עריכת טענה' : 'טענה חדשה'}
      onSubmit={submit}
      onCancel={onCancel}
      saveLabel={initial ? 'שמירת השינויים' : 'הוספה'}
      note={wasApproved ? 'הטענה אושרה בעבר. לאחר שמירת שינוי היא תחזור לסטטוס "ממתין לסקירה".' : undefined}
    >
      <div>
        <label htmlFor={`${id}-text`} className={LABEL_CLASSES}>
          נוסח הטענה
        </label>
        <textarea
          id={`${id}-text`}
          dir="auto"
          autoFocus
          value={text}
          onChange={(event) => setText(event.target.value)}
          aria-invalid={showError && missingText}
          aria-describedby={showError && missingText ? `${id}-error` : undefined}
          className={TEXTAREA_CLASSES}
        />
        {showError && missingText && (
          <p id={`${id}-error`} className={FIELD_ERROR_CLASSES}>
            יש להזין את נוסח הטענה.
          </p>
        )}
      </div>
      <SideSelect id={`${id}-side`} value={side} onChange={setSide} />
      {!initial && (
        <div>
          <label htmlFor={`${id}-quote`} className={LABEL_CLASSES}>
            ציטוט מהמסמך (רשות)
          </label>
          <textarea id={`${id}-quote`} dir="auto" value={quote} onChange={(event) => setQuote(event.target.value)} className={TEXTAREA_CLASSES} />
          <p className="mt-1 text-xs text-muted">יש להעתיק מילה במילה מהמסמך. השרת יבדוק את הציטוט בחישוב מחדש.</p>
        </div>
      )}
    </EditorFrame>
  )
}
