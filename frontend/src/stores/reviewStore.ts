import { create } from 'zustand'
import { toRequestFailure } from '../services/apiClient'
import { evaluateReview } from '../services/qbafApi'
import type { ReviewAction, ReviewChange, ReviewEntityType, ReviewItems, ReviewSession, ReviewStatus } from '../types/review'
import { frozenCopy, localId } from '../utils/freeze'
import { buildEvaluateRequest } from '../utils/evaluateRequest'
import {
  createReviewSession,
  diffFields,
  EDITABLE_FIELDS,
  nextManualClaimId,
  nextManualRelationKey,
  type EditableFields,
  type ReviewStartInput,
} from '../utils/reviewChanges'
import { getClaimRelations } from '../utils/reviewSelectors'

type RemoveOutcome = 'removed' | 'not-manual' | 'has-dependents' | 'not-found'

export type EvaluateOutcome = 'started' | 'busy' | 'no-session'

interface ReviewState {
  /** The review of the current analysis run, or null. Never persisted: a reload clears it. */
  session: ReviewSession | null

  /** Starts the review of a successful /api/analyze response (called by the analysis session store). */
  startReview: (input: ReviewStartInput) => void
  addItem: <T extends ReviewEntityType>(entityType: T, fields: EditableFields[T]) => string | null
  /** Edits an item. Editing an approved item sends it back for review. Returns whether anything changed. */
  updateItem: <T extends ReviewEntityType>(entityType: T, id: string, fields: EditableFields[T]) => boolean
  /** Changes the review status. The root claim cannot be rejected. Returns whether it changed. */
  setReviewStatus: (entityType: ReviewEntityType, id: string, status: ReviewStatus) => boolean
  /** Removes an item the reviewer added. Received items are rejected instead, never deleted. */
  removeItem: (entityType: ReviewEntityType, id: string) => RemoveOutcome
  /** Sends the reviewed graph to /api/evaluate. One request at a time. */
  evaluate: () => EvaluateOutcome
  clearReview: () => void
}

const STATUS_ACTION: Record<ReviewStatus, ReviewAction> = { approved: 'approve', rejected: 'reject', pending: 'reopen' }

const pickEditable = (entityType: ReviewEntityType, item: object) =>
  Object.fromEntries(EDITABLE_FIELDS[entityType].map((field) => [field, (item as Record<string, unknown>)[field]]))

let inFlight: { requestId: string; controller: AbortController } | null = null

const now = () => new Date().toISOString()

/**
 * The review draft of the current analysis run. The received response is frozen; edits go to the
 * working copy and are logged as changes. Not persisted: legal content never goes to localStorage.
 */
export const useReviewStore = create<ReviewState>()((set, get) => {
  /** Applies new items and appends the change log. Each change makes an earlier evaluation outdated. */
  const commit = (items: ReviewItems, entries: Omit<ReviewChange, 'seq' | 'at'>[]) => {
    const session = get().session
    if (!session) return
    const at = now()
    const changes = [...session.changes]
    for (const entry of entries) changes.push({ ...entry, seq: changes.length + 1, at })
    set({ session: { ...session, items, changes } })
  }

  const replace = <T extends ReviewEntityType>(items: ReviewItems, entityType: T, current: ReviewItems[T][number], next: ReviewItems[T][number]) => ({
    ...items,
    [entityType]: (items[entityType] as ReviewItems[T][number][]).map((item) => (item === current ? next : item)),
  })

  return {
    session: null,

    startReview: (input) => {
      inFlight?.controller.abort()
      inFlight = null
      set({ session: createReviewSession(input) })
    },

    addItem: (entityType, fields) => {
      const session = get().session
      if (!session) return null
      const id = entityType === 'claim' ? nextManualClaimId(session.items.claim) : nextManualRelationKey(session.items.relation)
      const item = { ...fields, id, origin: 'manual', reviewStatus: 'pending' }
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
      const updated = { ...current, ...fields, reviewStatus: reopen ? 'pending' : current.reviewStatus }
      const entries: Omit<ReviewChange, 'seq' | 'at'>[] = [{ entityType, entityId: id, action: 'update', ...diff }]
      if (reopen) entries.push({ entityType, entityId: id, action: 'reopen', before: { reviewStatus: 'approved' }, after: { reviewStatus: 'pending' } })
      commit(replace(session.items, entityType, current, updated as typeof current), entries)
      return true
    },

    setReviewStatus: (entityType, id, status) => {
      const session = get().session
      const current = session?.items[entityType].find((item) => item.id === id)
      if (!session || !current || current.reviewStatus === status) return false
      // The root claim is protected: rejecting it would remove the claim the analysis is about.
      if (entityType === 'claim' && id === session.rootId && status === 'rejected') return false
      commit(replace(session.items, entityType, current, { ...current, reviewStatus: status }), [
        { entityType, entityId: id, action: STATUS_ACTION[status], before: { reviewStatus: current.reviewStatus }, after: { reviewStatus: status } },
      ])
      return true
    },

    removeItem: (entityType, id) => {
      const session = get().session
      const current = session?.items[entityType].find((item) => item.id === id)
      if (!session || !current) return 'not-found'
      if (current.origin !== 'manual') return 'not-manual'
      if (entityType === 'claim' && getClaimRelations(session.items, id).length > 0) return 'has-dependents'
      const items = { ...session.items, [entityType]: session.items[entityType].filter((item) => item !== current) }
      commit(items, [{ entityType, entityId: id, action: 'remove', before: pickEditable(entityType, current) }])
      return 'removed'
    },

    evaluate: () => {
      const session = get().session
      if (!session) return 'no-session'
      if (session.evaluation.status === 'submitting') return 'busy'

      const requestId = localId()
      const draftRevision = session.changes.length
      const body = buildEvaluateRequest(session)
      const controller = new AbortController()
      inFlight = { requestId, controller }
      set({ session: { ...session, evaluation: { status: 'submitting', requestId, draftRevision, sentAt: now() } } })

      /** Applies an answer only to the request that is still awaited, in the same review. */
      const stillCurrent = () => {
        const latest = get().session
        return latest !== null && latest.analysisSessionId === session.analysisSessionId &&
          latest.evaluation.status === 'submitting' && latest.evaluation.requestId === requestId ? latest : null
      }

      evaluateReview(body, controller.signal)
        .then((response) => {
          const latest = stillCurrent()
          if (!latest) return
          set({ session: { ...latest, evaluation: { status: 'idle' }, evaluated: { response: frozenCopy(response), draftRevision, receivedAt: now() } } })
        })
        .catch((error: unknown) => {
          const latest = stillCurrent()
          if (!latest) return
          const failure = toRequestFailure(error)
          set({ session: { ...latest, evaluation: failure.kind === 'aborted' ? { status: 'idle' } : { status: 'failed', failure, draftRevision, failedAt: now() } } })
        })
        .finally(() => {
          if (inFlight?.requestId === requestId) inFlight = null
        })
      return 'started'
    },

    clearReview: () => {
      inFlight?.controller.abort()
      inFlight = null
      set({ session: null })
    },
  }
})
