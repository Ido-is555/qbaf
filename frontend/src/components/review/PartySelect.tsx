import { LABEL_CLASSES, SELECT_CLASSES } from '../../constants/formStyles'
import { PARTIES, PARTY_DISPLAY } from '../../constants/reviewConfig'
import type { Party } from '../../types/argumentation'

interface PartySelectProps {
  id: string
  value: Party
  onChange: (party: Party) => void
}

/** Party attribution, including "unknown" for attribution the reviewer cannot determine. */
export function PartySelect({ id, value, onChange }: PartySelectProps) {
  const isKnown = PARTIES.includes(value)
  return (
    <div>
      <label htmlFor={id} className={LABEL_CLASSES}>
        שיוך לצד
      </label>
      <select id={id} value={isKnown ? value : ''} onChange={(event) => onChange(event.target.value as Party)} className={SELECT_CLASSES}>
        {!isKnown && (
          <option value="" disabled>
            שיוך לא תקין: יש לבחור
          </option>
        )}
        {PARTIES.map((party) => (
          <option key={party} value={party}>
            {PARTY_DISPLAY[party].label}
          </option>
        ))}
      </select>
    </div>
  )
}
