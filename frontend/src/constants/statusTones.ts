/** Semantic tones used for statuses across the app, mapped onto the theme's color tokens. */
export type StatusTone = 'neutral' | 'info' | 'success' | 'danger' | 'warning'

/** Tinted background with matching text, for badges. */
export const STATUS_TONE_BADGE: Record<StatusTone, string> = {
  neutral: 'bg-surface-muted text-muted',
  info: 'bg-accent/10 text-accent',
  success: 'bg-success/10 text-success',
  danger: 'bg-danger/10 text-danger',
  warning: 'bg-warning/10 text-warning',
}

/** Text (and icon) color only. */
export const STATUS_TONE_TEXT: Record<StatusTone, string> = {
  neutral: 'text-muted',
  info: 'text-accent',
  success: 'text-success',
  danger: 'text-danger',
  warning: 'text-warning',
}
