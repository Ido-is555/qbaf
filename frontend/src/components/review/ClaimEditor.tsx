import { useId, useState } from 'react'
import { FIELD_ERROR_CLASSES, LABEL_CLASSES, TEXTAREA_CLASSES } from '../../constants/formStyles'
import type { ClaimFields } from '../../utils/reviewChanges'
import { EditorFrame } from './EditorFrame'
import { PartySelect } from './PartySelect'

interface ClaimEditorProps {
  /** Current values; omitted when adding a claim. */
  initial?: ClaimFields
  wasApproved?: boolean
  onSave: (fields: ClaimFields) => void
  onCancel: () => void
}

/** Edits a claim's wording and party. Its source reference is never editable. */
export function ClaimEditor({ initial, wasApproved = false, onSave, onCancel }: ClaimEditorProps) {
  const id = useId()
  const [text, setText] = useState(initial?.text ?? '')
  const [party, setParty] = useState(initial?.party ?? 'unknown')
  const [showError, setShowError] = useState(false)
  const missingText = !text.trim()

  const submit = () => {
    if (missingText) return setShowError(true)
    onSave({ text: text.trim(), party })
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
      <PartySelect id={`${id}-party`} value={party} onChange={setParty} />
    </EditorFrame>
  )
}
