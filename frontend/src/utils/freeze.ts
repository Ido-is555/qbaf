/** Freezes an object graph in place. */
function deepFreezeInPlace<T>(value: T): Readonly<T> {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value)
    for (const child of Object.values(value)) deepFreezeInPlace(child)
  }
  return value
}

/** A frozen deep copy: later changes to the input, or attempts to change the copy, cannot alter it. */
export function frozenCopy<T>(value: T): Readonly<T> {
  return deepFreezeInPlace(structuredClone(value))
}

/** A new identifier for client-side records. Not a server identifier. */
export function localId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}
