const UNITS = ['B', 'KB', 'MB', 'GB'] as const

const numberFormat = new Intl.NumberFormat('he-IL', { maximumFractionDigits: 1 })

/** Formats a byte count for display, e.g. "1.4 MB". */
export function formatFileSize(bytes: number): string {
  let value = bytes
  let unitIndex = 0
  while (value >= 1024 && unitIndex < UNITS.length - 1) {
    value /= 1024
    unitIndex += 1
  }
  return `${numberFormat.format(value)} ${UNITS[unitIndex]}`
}
