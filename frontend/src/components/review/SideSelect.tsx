import { LABEL_CLASSES, SELECT_CLASSES } from '../../constants/formStyles'
import { SIDE_DISPLAY, SIDES } from '../../constants/reviewConfig'
import type { Side } from '../../types/qbaf'

interface SideSelectProps {
  id: string
  value: Side
  onChange: (side: Side) => void
}

/** The side that raised a claim, in the backend's vocabulary, including "unknown". */
export function SideSelect({ id, value, onChange }: SideSelectProps) {
  return (
    <div>
      <label htmlFor={id} className={LABEL_CLASSES}>
        הצד שהעלה את הטענה
      </label>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value as Side)} className={SELECT_CLASSES}>
        {SIDES.map((side) => (
          <option key={side} value={side}>
            {SIDE_DISPLAY[side].label}
          </option>
        ))}
      </select>
    </div>
  )
}
