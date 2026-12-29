import { useCallback, useEffect, useState } from 'react'
import { toRequestFailure, type RequestFailure } from '../services/apiClient'

type RemoteList<T> = { status: 'loading' } | { status: 'failed'; failure: RequestFailure } | { status: 'ready'; items: T[] }

/** Loads a list when the component mounts, and again on `reload`. `load` must be a stable function. */
export function useRemoteList<T>(load: (signal: AbortSignal) => Promise<T[]>) {
  const [state, setState] = useState<RemoteList<T>>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    load(controller.signal)
      .then((items) => {
        if (!controller.signal.aborted) setState({ status: 'ready', items })
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setState({ status: 'failed', failure: toRequestFailure(error) })
      })
    return () => controller.abort()
  }, [load, attempt])

  const reload = useCallback(() => {
    setState({ status: 'loading' })
    setAttempt((value) => value + 1)
  }, [])

  return { state, reload }
}
