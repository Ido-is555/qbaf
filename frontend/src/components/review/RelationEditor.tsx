import { ArrowDown, TriangleAlert } from 'lucide-react'
import { useId, useState } from 'react'
import { FIELD_ERROR_CLASSES, LABEL_CLASSES, SELECT_CLASSES } from '../../constants/formStyles'
import { RELATION_TYPE_DISPLAY } from '../../constants/reviewConfig'
import type { RelationType } from '../../types/argumentation'
import type { ReviewedClaim } from '../../types/review'
import { cn } from '../../utils/cn'
import type { RelationFields } from '../../utils/reviewChanges'
import { EditorFrame } from './EditorFrame'

interface RelationEditorProps {
  initial?: RelationFields
  wasApproved?: boolean
  claims: ReviewedClaim[]
  /** Returns the id of another active relation with the same endpoints and type, if any. */
  findDuplicate: (fields: RelationFields) => string | null
  onSave: (fields: RelationFields) => void
  onCancel: () => void
}

const TYPES: RelationType[] = ['support', 'attack']
const optionLabel = (claim: ReviewedClaim) => {
  const text = claim.text.length > 70 ? `${claim.text.slice(0, 70)}…` : claim.text
  return `${claim.id} · ${text || 'ללא נוסח'}`
}

/** Chooses the source claim, the target claim and the relation type. Direction reads top to bottom. */
export function RelationEditor({ initial, wasApproved = false, claims, findDuplicate, onSave, onCancel }: RelationEditorProps) {
  const id = useId()
  const [sourceClaimId, setSource] = useState(initial?.sourceClaimId ?? '')
  const [targetClaimId, setTarget] = useState(initial?.targetClaimId ?? '')
  const [type, setType] = useState<RelationType>(initial?.type ?? 'support')
  const [showErrors, setShowErrors] = useState(false)

  const fields: RelationFields = { sourceClaimId, targetClaimId, type }
  const missingEndpoint = !sourceClaimId || !targetClaimId
  const duplicateOf = missingEndpoint ? null : findDuplicate(fields)
  const isSelf = !missingEndpoint && sourceClaimId === targetClaimId

  const submit = () => {
    if (missingEndpoint || duplicateOf) return setShowErrors(true)
    onSave(fields)
  }

  // Rejected claims cannot take part in the graph, so they are offered only if already selected.
  const options = (selected: string) => claims.filter((claim) => claim.reviewStatus !== 'rejected' || claim.id === selected)
  const known = new Set(claims.map((claim) => claim.id))

  const endpoint = (label: string, value: string, onChange: (value: string) => void, suffix: string) => (
    <div>
      <label htmlFor={`${id}-${suffix}`} className={LABEL_CLASSES}>
        {label}
      </label>
      <select id={`${id}-${suffix}`} value={value} onChange={(event) => onChange(event.target.value)} className={SELECT_CLASSES}>
        <option value="">בחירת טענה…</option>
        {value && !known.has(value) && <option value={value}>{value} · טענה שאינה קיימת</option>}
        {options(value).map((claim, index) => (
          <option key={`${claim.id}-${index}`} value={claim.id}>
            {optionLabel(claim)}
            {claim.reviewStatus === 'rejected' ? ' (נדחתה)' : ''}
          </option>
        ))}
      </select>
    </div>
  )

  return (
    <EditorFrame
      title={initial ? 'עריכת קשר' : 'קשר חדש'}
      onSubmit={submit}
      onCancel={onCancel}
      saveLabel={initial ? 'שמירת השינויים' : 'הוספה'}
      note={wasApproved ? 'הקשר אושר בעבר. לאחר שמירת שינוי הוא יחזור לסטטוס "ממתין לסקירה".' : undefined}
    >
      {endpoint('טענת המקור', sourceClaimId, setSource, 'source')}
      <fieldset>
        <legend className={LABEL_CLASSES}>
          <span className="inline-flex items-center gap-1">
            <ArrowDown className="size-3.5" aria-hidden="true" />
            סוג הקשר: טענת המקור…
          </span>
        </legend>
        <div className="flex gap-2">
          {TYPES.map((value) => {
            const { verb, icon: Icon, badge } = RELATION_TYPE_DISPLAY[value]
            return (
              <label
                key={value}
                className={cn(
                  'flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border text-sm font-medium has-focus-visible:outline-2 has-focus-visible:outline-accent',
                  type === value ? badge : 'border-border bg-surface text-muted hover:bg-surface-muted',
                )}
              >
                <input type="radio" name={`${id}-type`} value={value} checked={type === value} onChange={() => setType(value)} className="sr-only" />
                <Icon className="size-4" aria-hidden="true" />
                {verb}
              </label>
            )
          })}
        </div>
      </fieldset>
      {endpoint('טענת היעד', targetClaimId, setTarget, 'target')}

      {showErrors && missingEndpoint && <p className={FIELD_ERROR_CLASSES}>יש לבחור טענת מקור וטענת יעד.</p>}
      {duplicateOf && (
        <p className={FIELD_ERROR_CLASSES} role="alert">
          קשר זהה כבר קיים ({duplicateOf}). לא ניתן להוסיף אותו שוב.
        </p>
      )}
      {isSelf && (
        <p className="flex items-center gap-1.5 text-xs text-warning">
          <TriangleAlert className="size-3.5 shrink-0" aria-hidden="true" />
          טענת המקור וטענת היעד זהות. קשר כזה יסומן לבדיקה.
        </p>
      )}
    </EditorFrame>
  )
}
