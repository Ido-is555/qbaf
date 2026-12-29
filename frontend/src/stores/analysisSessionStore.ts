import { create } from 'zustand'
import { toRequestFailure } from '../services/apiClient'
import type { OpenedAnalysis } from '../services/libraryApi'
import { analyzeDocument } from '../services/qbafApi'
import type { AnalysisSession, SessionEvent } from '../types/analysisSession'
import { frozenCopy, localId } from '../utils/freeze'
import { useReviewStore } from './reviewStore'

export type StartOutcome = 'started' | 'busy'

interface AnalysisSessionState {
  /** The current analysis run, or null. Not persisted: a reload clears it. */
  session: AnalysisSession | null

  /**
   * Sends a document for analysis, replacing any previous run and its review. Refused while a
   * request is in flight, so a double click never sends twice.
   */
  startAnalysis: (input: { filename: string; text: string }) => StartOutcome
  /** Opens an analysis from the local database, replacing the current run and its review. */
  openSaved: (saved: OpenedAnalysis) => StartOutcome
  /** Sends the same text again after a failure or cancellation. */
  retry: () => void
  /** Cancels the request in flight. Its answer, if it still arrives, is ignored. */
  cancel: () => void
  clearSession: () => void
}

/** The in-flight request. Module state: an AbortController is not data to render. */
let inFlight: { sessionId: string; attempt: number; controller: AbortController } | null = null

const now = () => new Date().toISOString()

/**
 * The analysis run of this tab: the exact text sent, the state of the request and the validated
 * response. Responses are applied only to the run and attempt that requested them, so an answer
 * that arrives after a cancellation, a retry or a new analysis is discarded.
 */
export const useAnalysisSessionStore = create<AnalysisSessionState>()((set, get) => {
  const addEvent = (session: AnalysisSession, type: SessionEvent['type'], message?: string): SessionEvent[] => [
    ...session.events,
    { id: localId(), type, at: now(), attempt: session.attempt, ...(message ? { message } : {}) },
  ]

  /** Whether `sessionId`/`attempt` is still the request the UI is waiting for. */
  const isCurrent = (sessionId: string, attempt: number) => {
    const session = get().session
    return session?.id === sessionId && session.attempt === attempt && session.state.status === 'submitting'
  }

  const run = async (session: AnalysisSession) => {
    inFlight?.controller.abort()
    const controller = new AbortController()
    inFlight = { sessionId: session.id, attempt: session.attempt, controller }

    try {
      const response = await analyzeDocument({ filename: session.filename, text: session.sourceText }, controller.signal)
      if (!isCurrent(session.id, session.attempt)) return
      const result = frozenCopy(response)
      const current = get().session!
      set({ session: { ...current, state: { status: 'succeeded', receivedAt: now() }, result, events: addEvent(current, 'response-received') } })
      useReviewStore.getState().startReview({
        analysisSessionId: current.id,
        filename: current.filename,
        sourceText: current.sourceText,
        result,
      })
    } catch (error) {
      if (!isCurrent(session.id, session.attempt)) return
      const failure = toRequestFailure(error)
      const current = get().session!
      if (failure.kind === 'aborted') return
      set({ session: { ...current, state: { status: 'failed', failure, failedAt: now() }, events: addEvent(current, 'request-failed', failure.message) } })
    } finally {
      if (inFlight?.controller === controller) inFlight = null
    }
  }

  const send = (session: AnalysisSession) => {
    const sending = { ...session, sentAt: now(), state: { status: 'submitting' } as const }
    sending.events = addEvent(sending, 'request-sent')
    set({ session: sending })
    void run(sending)
  }

  return {
    session: null,

    startAnalysis: ({ filename, text }) => {
      if (get().session?.state.status === 'submitting') return 'busy'
      useReviewStore.getState().clearReview()
      send({ id: localId(), filename, sourceText: text, attempt: 1, sentAt: now(), state: { status: 'submitting' }, result: null, events: [] })
      return 'started'
    },

    openSaved: ({ filename, sourceText, createdAt, reviewedAt, result: received }) => {
      if (get().session?.state.status === 'submitting') return 'busy'
      const result = frozenCopy(received)
      const id = localId()
      set({ session: {
        id, filename, sourceText, attempt: 1, sentAt: createdAt, state: { status: 'succeeded', receivedAt: createdAt }, result,
        events: [{ id: localId(), type: 'opened-from-database', at: now(), attempt: 1 }],
      } })
      useReviewStore.getState().startReview({ analysisSessionId: id, filename, sourceText, result, reviewedAt })
      return 'started'
    },

    retry: () => {
      const session = get().session
      if (!session || (session.state.status !== 'failed' && session.state.status !== 'cancelled')) return
      send({ ...session, attempt: session.attempt + 1 })
    },

    cancel: () => {
      const session = get().session
      if (!session || session.state.status !== 'submitting') return
      inFlight?.controller.abort()
      inFlight = null
      set({ session: { ...session, state: { status: 'cancelled', cancelledAt: now() }, events: addEvent(session, 'request-cancelled') } })
    },

    clearSession: () => {
      inFlight?.controller.abort()
      inFlight = null
      useReviewStore.getState().clearReview()
      set({ session: null })
    },
  }
})
