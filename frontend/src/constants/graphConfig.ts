import type { Side } from '../types/qbaf'

/** Edge colour of a claim on the map, by the side that raised it. */
export const SIDE_ACCENT: Record<Side, string> = {
  plaintiff: 'border-s-plaintiff',
  defendant: 'border-s-defendant',
  court: 'border-s-primary-soft',
  unknown: 'border-s-muted',
}

/** Mirrors LEAN_PLAINTIFF and LEAN_DEFENDANT of the engine. For drawing the scale only. */
export const LEANING_THRESHOLDS = { defendant: 0.45, plaintiff: 0.55 }

const UNCLEAR_REASON_LABEL: Record<string, string> = {
  quote_not_found: 'הציטוט לא אותר במסמך',
  quote_missing: 'לא סופק ציטוט',
  balanced: 'התמיכה וההתקפה כמעט מאוזנות',
}

export const describeReasons = (reasons: readonly string[]) =>
  reasons.map((reason) => UNCLEAR_REASON_LABEL[reason] ?? reason).join('. ')
