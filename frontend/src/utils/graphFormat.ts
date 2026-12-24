/** Up to three digits: 0.453 must not look like the 0.45 threshold. */
const strength = new Intl.NumberFormat('he-IL', { minimumFractionDigits: 2, maximumFractionDigits: 3 })

export const formatStrength = (value: number) => strength.format(value)
/** Size of an influence, without a sign: the wording states the direction. */
export const formatEffect = (value: number) => strength.format(Math.abs(value))
