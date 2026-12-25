import { ArrowDown, TriangleAlert } from 'lucide-react'
import { useId, useState } from 'react'
import { FIELD_ERROR_CLASSES, LABEL_CLASSES, SELECT_CLASSES } from '../../constants/formStyles'
import { RELATION_TYPE_DISPLAY, ROOT_LABEL } from '../../constants/reviewConfig'
import type { EdgeType } from '../../types/qbaf'
import type { ReviewNode } from '../../types/review'
import { cn } from '../../utils/cn'
import type { RelationFields } from '../../utils/reviewChanges'
import { EditorFrame } from './EditorFrame'

/** Another active relation between the same two claims in the same direction. */
export interface PairConflict {
  kind: 'duplicate' | 'conflict'
}

interface RelationEditorProps {
  initial?: RelationFields
  wasApproved?: boolean
  claims: ReviewNode[]
  rootId: string
  findPairConflict: (fields: RelationFields) => PairConflict | null
  onSave: (fields: RelationFields) => void
  onCancel: () => void
}

const TYPES: EdgeType[] = ['support', 'attack']

/**
 * Chooses the source claim (the one that supports or attacks), the type and the target claim.
 * Combinations the backend would silently drop (a claim to itself, a second relation between the
 * same claims) cannot be saved.
 */
export function RelationEditor({ initial, wasApproved = false, claims, rootId, findPairConflict, onSave, onCancel }: RelationEditorProps) {
  const id = useId()
  const [source, setSource] = useState(initial?.source ?? '')
  const [target, setTarget] = useState(initial?.target ?? '')
  const [type, setType] = useState<EdgeType>(initial?.type ?? 'support')
  const [showErrors, setShowErrors] = useState(false)

  const fields: RelationFields = { source, target, type }
  const missingEndpoint = !source || !target
  const isSelf = !missingEndpoint && source === target
  const conflict = missingEndpoint || isSelf ? null : findPairConflict(fields)
  const fromRoot = source !== '' && source === rootId

  const submit = () => {
    if (missingEndpoint || isSelf || conflict) return setShowErrors(true)
    onSave(fields)
  }

  // Rejected claims leave the graph, so they are offered only if already selected.
  const options = (selected: string) => claims.filter((claim) => claim.reviewStatus !== 'rejected' || claim.id === selected)
  const known = new Set(claims.map((claim) => claim.id))
  const optionLabel = (claim: ReviewNode) => {
    const text = claim.claim_he.length > 70 ? `${claim.claim_he.slice(0, 70)}…` : claim.claim_he
    return `${claim.id}${claim.id === rootId ? ` (${ROOT_LABEL})` : ''} · ${text || 'ללא נוסח'}${claim.reviewStatus === 'rejected' ? ' (נדחתה)' : ''}`
  }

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
      {endpoint('טענת המקור (התומכת או התוקפת)', source, setSource, 'source')}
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
      {endpoint('טענת היעד (המושפעת)', target, setTarget, 'target')}

      {showErrors && missingEndpoint && <p className={FIELD_ERROR_CLASSES}>יש לבחור טענת מקור וטענת יעד.</p>}
      {isSelf && (
        <p className={FIELD_ERROR_CLASSES} role="alert">
          טענה אינה יכולה לתמוך בעצמה או לתקוף את עצמה.
        </p>
      )}
      {conflict && (
        <p className={FIELD_ERROR_CLASSES} role="alert">
          {conflict.kind === 'duplicate'
            ? 'קשר זהה כבר קיים. לא ניתן להוסיף אותו שוב.'
            : 'כבר קיים קשר בין אותן טענות באותו כיוון, מסוג אחר. יש לערוך את הקשר הקיים או לדחות אותו.'}
        </p>
      )}
      {fromRoot && (
        <p className="flex items-center gap-1.5 text-xs text-warning">
          <TriangleAlert className="size-3.5 shrink-0" aria-hidden="true" />
          קשר שיוצא מהטענה המרכזית יסומן לבדיקה: לפי החוזה הטענה המרכזית היא יעד בלבד.
        </p>
      )}
    </EditorFrame>
  )
}
