import { parseTimestamp } from './agentExecution'

const timeFormat = new Intl.DateTimeFormat('he-IL', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
const dateTimeFormat = new Intl.DateTimeFormat('he-IL', {
  day: 'numeric',
  month: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
})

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
