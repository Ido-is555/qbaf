import { create } from 'zustand'
import type { ExtractionResult } from '../types/argumentation'
import type {
  ReviewAction,
  ReviewChange,
  ReviewEntityType,
  ReviewItems,
  ReviewSession,
  ReviewStatus,
} from '../types/review'
import {
  createReviewSession,
  diffFields,
  EDITABLE_FIELDS,
  freezeExtraction,
  type EditableFields,
} from '../utils/reviewChanges'
import { getClaimDependents } from '../utils/reviewSelectors'
import { useExecutionStore } from './executionStore'

/** What happened to an extraction result handed to the store. */
export type ReceiveOutcome =
  /** Became the review baseline. */
  | 'applied'
  /** Newer, but the draft has changes: kept aside until the user chooses to load it. */
  | 'deferred'
  /** Belongs to an analysis other than the tracked one: discarded. */
  | 'not-tracked'
  /** Not newer than what the review already has: discarded. */
  | 'stale'

type RemoveOutcome = 'removed' | 'not-manual' | 'has-dependents' | 'not-found'

interface ReviewState {
  /** The review of the tracked analysis, or null. Never persisted: reload clears it. */
  session: ReviewSession | null

  /** Entry point for extraction results from the backend adapter (services/resultsService.ts). */
  receiveExtraction: (result: ExtractionResult) => ReceiveOutcome
  /** Replaces the draft with the deferred newer extraction, discarding the draft's changes. */
  applyIncoming: () => void
  addItem: <T extends ReviewEntityType>(entityType: T, fields: EditableFields[T]) => string | null
  /** Edits an item. Editing an approved item sends it back for review. Returns whether anything changed. */
  updateItem: <T extends ReviewEntityType>(entityType: T, id: string, fields: EditableFields[T]) => boolean
  setReviewStatus: (entityType: ReviewEntityType, id: string, status: ReviewStatus) => void
  /**
   * Removes a manually added item. Extracted items can only be rejected, so source data is never
   * deleted; a claim that evidence or relations still refer to is never removed.
   */
  removeItem: (entityType: ReviewEntityType, id: string) => RemoveOutcome
  /** Records the server's confirmation that graph construction can proceed (future submission flow). */
  confirmGraphReadiness: (analysisId: string) => void
  clearReview: () => void
}

const STATUS_ACTION: Record<ReviewStatus, ReviewAction> = { approved: 'approve', rejected: 'reject', pending: 'reopen' }

const pickEditable = (entityType: ReviewEntityType, item: object) =>
  Object.fromEntries(EDITABLE_FIELDS[entityType].map((field) => [field, structuredClone((item as Record<string, unknown>)[field])]))

function nextManualId(items: ReviewItems, entityType: ReviewEntityType): string {
  const taken = new Set(items[entityType].map((item) => item.id))
  let n = items[entityType].filter((item) => item.origin === 'manual').length + 1
  while (taken.has(`manual-${entityType}-${n}`)) n += 1
  return `manual-${entityType}-${n}`
}

/**
 * Review drafts, scoped to the backend-issued analysis ID of the tracked analysis
 * (stores/executionStore.ts). The original extraction is frozen; edits go to a working copy and are
 * logged as changes. Not persisted: legal content never goes to localStorage.
 *
 * Nothing in the app calls receiveExtraction() yet: results cannot be loaded until the results
 * contract exists (services/resultsService.ts), so this store stays empty in production.
 */
export const useReviewStore = create<ReviewState>()((set, get) => {
  /** Applies a change to the session's items and appends it to the change log. */
  const commit = (
    items: ReviewItems,
    entries: Omit<ReviewChange, 'seq' | 'at'>[],
  ) => {
    const session = get().session
    if (!session) return
    const at = new Date().toISOString()
    const changes = [...session.changes]
    for (const entry of entries) changes.push({ ...entry, seq: changes.length + 1, at })
    // Any change invalidates a previous server confirmation of graph readiness.
    set({ session: { ...session, items, changes, graphReadinessConfirmed: false } })
  }

  return {
    session: null,

    receiveExtraction: (result) => {
      const trackedId = useExecutionStore.getState().tracked?.analysisId
      if (!trackedId || result.analysisId !== trackedId) return 'not-tracked'

      const session = get().session
      if (!session || session.analysisId !== result.analysisId) {
        set({ session: createReviewSession(result) })
        return 'applied'
      }

      const latest = session.incoming?.revision ?? session.original.revision
      if (latest !== undefined && result.revision !== undefined && result.revision <= latest) return 'stale'

      // Never overwrite the reviewer's work: a newer result waits until they choose to load it.
      if (session.changes.length > 0) {
        set({ session: { ...session, incoming: freezeExtraction(result) } })
        return 'deferred'
      }
      set({ session: createReviewSession(result) })
      return 'applied'
    },

    applyIncoming: () => {
      const incoming = get().session?.incoming
      if (incoming) set({ session: createReviewSession(structuredClone(incoming) as ExtractionResult) })
    },

    addItem: (entityType, fields) => {
      const session = get().session
      if (!session) return null
      const id = nextManualId(session.items, entityType)
      const item = { ...structuredClone(fields), id, origin: 'manual', reviewStatus: 'pending' }
      const items = { ...session.items, [entityType]: [...session.items[entityType], item] }
      commit(items, [{ entityType, entityId: id, action: 'create', after: pickEditable(entityType, item) }])
      return id
    },

    updateItem: (entityType, id, fields) => {
      const session = get().session
      const current = session?.items[entityType].find((item) => item.id === id)
      if (!session || !current) return false
      const diff = diffFields(entityType, current, fields)
      if (!diff) return false

      const reopen = current.reviewStatus === 'approved'
      const updated = { ...current, ...structuredClone(fields), reviewStatus: reopen ? 'pending' : current.reviewStatus }
      const items = {
        ...session.items,
        [entityType]: session.items[entityType].map((item) => (item === current ? updated : item)),
      }
      const entries: Omit<ReviewChange, 'seq' | 'at'>[] = [{ entityType, entityId: id, action: 'update', ...diff }]
      if (reopen) {
        entries.push({ entityType, entityId: id, action: 'reopen', before: { reviewStatus: 'approved' }, after: { reviewStatus: 'pending' } })
      }
      commit(items, entries)
      return true
    },

    setReviewStatus: (entityType, id, status) => {
      const session = get().session
      const current = session?.items[entityType].find((item) => item.id === id)
      if (!session || !current || current.reviewStatus === status) return
      const items = {
        ...session.items,
        [entityType]: session.items[entityType].map((item) => (item === current ? { ...item, reviewStatus: status } : item)),
      }
      commit(items, [
        { entityType, entityId: id, action: STATUS_ACTION[status], before: { reviewStatus: current.reviewStatus }, after: { reviewStatus: status } },
      ])
    },

    removeItem: (entityType, id) => {
      const session = get().session
      const current = session?.items[entityType].find((item) => item.id === id)
      if (!session || !current) return 'not-found'
      if (current.origin !== 'manual') return 'not-manual'
      if (entityType === 'claim') {
        const dependents = getClaimDependents(session.items, id)
        if (dependents.evidence.length > 0 || dependents.relations.length > 0) return 'has-dependents'
      }
      const items = { ...session.items, [entityType]: session.items[entityType].filter((item) => item !== current) }
      commit(items, [{ entityType, entityId: id, action: 'remove', before: pickEditable(entityType, current) }])
      return 'removed'
    },

    confirmGraphReadiness: (analysisId) => {
      const session = get().session
      if (session?.analysisId === analysisId) set({ session: { ...session, graphReadinessConfirmed: true } })
    },

    clearReview: () => set({ session: null }),
  }
})
