import type { Claim, Evidence, ExtractionResult, Relation } from '../types/argumentation'
import type { ReviewEntityType, ReviewItems, ReviewSession } from '../types/review'

/** The fields a reviewer can edit, per entity type. Source references are never editable. */
export const EDITABLE_FIELDS = {
  claim: ['text', 'party'],
  evidence: ['description', 'party', 'claimIds'],
  relation: ['sourceClaimId', 'targetClaimId', 'type'],
} as const satisfies Record<ReviewEntityType, readonly string[]>

export type ClaimFields = Pick<Claim, (typeof EDITABLE_FIELDS.claim)[number]>
export type EvidenceFields = Pick<Evidence, (typeof EDITABLE_FIELDS.evidence)[number]>
export type RelationFields = Pick<Relation, (typeof EDITABLE_FIELDS.relation)[number]>
export interface EditableFields {
  claim: ClaimFields
  evidence: EvidenceFields
  relation: RelationFields
}

function deepFreeze<T>(value: T): Readonly<T> {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value)
    for (const child of Object.values(value)) deepFreeze(child)
  }
  return value
}

const isFiniteNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)

/** A frozen deep copy of an extraction result: the immutable baseline of a review. */
export function freezeExtraction(result: ExtractionResult): Readonly<ExtractionResult> {
  return deepFreeze(structuredClone(result))
}

/**
 * Starts a review of an extraction. Every extracted item starts pending. Values are copied as they
 * are: nothing is invented, and a base score is kept only when it is a real number.
 */
export function createReviewSession(result: ExtractionResult): ReviewSession {
  const original = freezeExtraction(result)
  const copy = structuredClone(result)
  const meta = (originalIndex: number) => ({ origin: 'extracted', reviewStatus: 'pending', originalIndex }) as const

  const items: ReviewItems = {
    claim: (copy.claims ?? []).map(({ baseScore, ...claim }, index) => ({
      ...claim,
      ...(isFiniteNumber(baseScore) ? { baseScore } : {}),
      ...meta(index),
    })),
    evidence: (copy.evidence ?? []).map((evidence, index) => ({
      ...evidence,
      claimIds: Array.isArray(evidence.claimIds) ? evidence.claimIds : [],
      ...meta(index),
    })),
    relation: (copy.relations ?? []).map((relation, index) => ({ ...relation, ...meta(index) })),
  }

  return { analysisId: result.analysisId, original, items, changes: [], incoming: null, graphReadinessConfirmed: false }
}

/** The original extracted record of an item, by its position in the extraction. */
export function findOriginal(
  original: Readonly<ExtractionResult>,
  entityType: ReviewEntityType,
  originalIndex: number,
): Readonly<Claim | Evidence | Relation> | undefined {
  const list = entityType === 'claim' ? original.claims : entityType === 'evidence' ? original.evidence : original.relations
  return list?.[originalIndex]
}

function sameValue(a: unknown, b: unknown): boolean {
  if (Array.isArray(a) && Array.isArray(b)) {
    // Associations are sets: order carries no meaning.
    const sortedA = [...a].sort()
    const sortedB = [...b].sort()
    return sortedA.length === sortedB.length && sortedA.every((value, index) => value === sortedB[index])
  }
  return a === b
}

/** Editable fields whose values differ, with copies of the values before and after. */
export function diffFields(
  entityType: ReviewEntityType,
  before: object,
  after: object,
): { before: Record<string, unknown>; after: Record<string, unknown> } | null {
  const diff = { before: {} as Record<string, unknown>, after: {} as Record<string, unknown> }
  for (const field of EDITABLE_FIELDS[entityType]) {
    const a = (before as Record<string, unknown>)[field]
    const b = (after as Record<string, unknown>)[field]
    if (!sameValue(a, b)) {
      diff.before[field] = structuredClone(a)
      diff.after[field] = structuredClone(b)
    }
  }
  return Object.keys(diff.after).length > 0 ? diff : null
}

/** Whether an extracted item now differs from what the extraction produced. */
export function isModified(session: ReviewSession, entityType: ReviewEntityType, item: { origin: string; originalIndex?: number }): boolean {
  if (item.origin !== 'extracted' || item.originalIndex === undefined) return false
  const original = findOriginal(session.original, entityType, item.originalIndex)
  return original ? diffFields(entityType, original, item) !== null : false
}
