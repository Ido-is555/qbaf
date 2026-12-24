const timeFormat = new Intl.DateTimeFormat('he-IL', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
const dateTimeFormat = new Intl.DateTimeFormat('he-IL', {
  day: 'numeric',
  month: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
})

/** Milliseconds parsed from an ISO timestamp, or null when absent or invalid. */
export function parseTimestamp(iso: string | undefined): number | null {
  if (!iso) return null
  const ms = Date.parse(iso)
  return Number.isNaN(ms) ? null : ms
}

/**
 * Duration between a start and an end. With no end, measures up to `now` (for something still
 * running). Null when the start is unknown or the result would be negative.
 */
export function getDuration(startedAt: string | undefined, completedAt: string | undefined, now: number): number | null {
  const start = parseTimestamp(startedAt)
  if (start === null) return null
  const end = completedAt === undefined ? now : parseTimestamp(completedAt)
  if (end === null || end < start) return null
  return end - start
}

/** Local clock time ("14:05:09") for today's timestamps, date and time otherwise. Null if invalid. */
export function formatTimestamp(iso: string | undefined, now = Date.now()): string | null {
  const ms = parseTimestamp(iso)
  if (ms === null) return null
  const sameDay = new Date(ms).toDateString() === new Date(now).toDateString()
  return (sameDay ? timeFormat : dateTimeFormat).format(ms)
}

/** Compact Hebrew duration, e.g. "1 שע׳ 4 דק׳", "2 דק׳ 5 שנ׳", "12 שנ׳". */
export function formatDuration(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  if (hours > 0) return `${hours} שע׳ ${minutes} דק׳`
  if (minutes > 0) return `${minutes} דק׳ ${seconds} שנ׳`
  return `${seconds} שנ׳`
}
