/** A backend score for display. The exact value is kept in the data; this only rounds what is shown. */
export function formatScore(score: number, decimals: number): string {
  return Number.isFinite(score) ? score.toFixed(decimals) : '—'
}
