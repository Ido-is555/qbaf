import { useId, useState } from 'react'
import { LABEL_CLASSES, TEXTAREA_CLASSES } from '../../constants/formStyles'
import { EditorFrame } from './EditorFrame'

interface QuoteEditorProps {
  initial: string
  claimText: string
  wasApproved: boolean
  onSave: (quote: string) => void
  onCancel: () => void
}

/**
 * Edits the quote (evidence.quote_he) of one claim. The quote belongs to the claim in the API, so
 * saving it is a change to that claim. Its position and status are recomputed by the backend.
 */
export function QuoteEditor({ initial, claimText, wasApproved, onSave, onCancel }: QuoteEditorProps) {
  const id = useId()
  const [quote, setQuote] = useState(initial)

  return (
    <EditorFrame
      title="עריכת ציטוט"
      onSubmit={() => onSave(quote)}
      onCancel={onCancel}
      saveLabel="שמירת הציטוט"
      note={wasApproved ? 'הטענה אושרה בעבר. לאחר שמירת הציטוט היא תחזור לסטטוס "ממתין לסקירה".' : undefined}
    >
      <p dir="auto" className="text-xs leading-5 text-muted">
        <span className="font-medium text-text">הטענה: </span>
        {claimText}
      </p>
      <div>
        <label htmlFor={`${id}-quote`} className={LABEL_CLASSES}>
          ציטוט מהמסמך
        </label>
        <textarea id={`${id}-quote`} dir="auto" autoFocus value={quote} onChange={(event) => setQuote(event.target.value)} className={TEXTAREA_CLASSES} />
        <p className="mt-1 text-xs text-muted">
          יש להעתיק מילה במילה מהמסמך. מיקום הציטוט וסטטוס הבדיקה יחושבו מחדש בשרת; עד אז הציטוט לא יסומן במסמך.
        </p>
      </div>
    </EditorFrame>
  )
}
