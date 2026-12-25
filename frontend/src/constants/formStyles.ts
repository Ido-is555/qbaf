/** Shared classes for compact form controls, matching the button and card styles. */
const FIELD_BASE =
  'w-full rounded-lg border border-border bg-surface text-sm text-text placeholder:text-muted/80 focus-visible:border-accent focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent/30 disabled:bg-surface-muted disabled:text-muted'

export const INPUT_CLASSES = `${FIELD_BASE} h-9 px-3`
export const SELECT_CLASSES = `${FIELD_BASE} h-9 px-2`
export const TEXTAREA_CLASSES = `${FIELD_BASE} min-h-20 resize-y px-3 py-2 leading-6`
export const LABEL_CLASSES = 'mb-1 block text-xs font-medium text-muted'
export const FIELD_ERROR_CLASSES = 'mt-1 text-xs text-danger'
