import { API_BASE_URL } from '../constants/apiConfig'

/*
 * Minimal JSON-over-HTTP client for the analysis backend. Every failure becomes an ApiError with a
 * Hebrew message that is safe to show: the backend's own `detail` text when it sent one, otherwise a
 * description of what went wrong. Nothing is retried automatically.
 */

export type ApiErrorKind =
  /** The server answered with an error status. */
  | 'http'
  /** No answer: server down, wrong address, CORS or connection problem. */
  | 'network'
  /** The answer is not in the documented structure. */
  | 'invalid-response'
  /** Cancelled by the client (a newer request replaced it, or the user cancelled). */
  | 'aborted'
  /** VITE_API_BASE_URL is not set in this build. */
  | 'not-configured'

const MAX_DETAIL_LENGTH = 600

export class ApiError extends Error {
  readonly kind: ApiErrorKind
  readonly status?: number
  /** Technical details for developers (validation problems, raw status); never shown as the message. */
  readonly technical?: string

  constructor(kind: ApiErrorKind, message: string, options: { status?: number; technical?: string } = {}) {
    super(message)
    this.name = 'ApiError'
    this.kind = kind
    this.status = options.status
    this.technical = options.technical
  }
}

/** A user-safe, serialisable description of a failure, as kept in the stores. */
export interface RequestFailure {
  kind: ApiErrorKind
  message: string
  status?: number
  technical?: string
}

export function toRequestFailure(error: unknown): RequestFailure {
  if (error instanceof ApiError) {
    return { kind: error.kind, message: error.message, status: error.status, technical: error.technical }
  }
  return { kind: 'network', message: 'אירעה שגיאה לא צפויה בשליחת הבקשה.' }
}

const truncate = (text: string) => (text.length > MAX_DETAIL_LENGTH ? `${text.slice(0, MAX_DETAIL_LENGTH)}…` : text)

/**
 * The message for an error status. The backend sends `{detail: "<Hebrew text>"}` for its own errors
 * (400, 422, 500). FastAPI's request validation also uses 422, but with `detail` as a list of
 * English objects; an unhandled exception gives a 500 with a plain-text body.
 */
function httpErrorMessage(status: number, body: unknown): { message: string; technical?: string } {
  const detail = typeof body === 'object' && body !== null ? (body as { detail?: unknown }).detail : undefined
  if (typeof detail === 'string' && detail.trim()) return { message: truncate(detail.trim()) }
  if (Array.isArray(detail)) {
    return { message: `השרת דחה את מבנה הבקשה (${status}).`, technical: truncate(JSON.stringify(detail)) }
  }
  if (status >= 500) return { message: `אירעה שגיאה בשרת הניתוח (${status}).` }
  return { message: `השרת החזיר שגיאה (${status}).` }
}

/** POSTs JSON and returns the parsed JSON body. Throws ApiError. */
export function postJson(path: string, body: unknown, signal?: AbortSignal): Promise<unknown> {
  return requestJson(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }, signal)
}

/** GETs a JSON body. Throws ApiError. */
export function getJson(path: string, signal?: AbortSignal): Promise<unknown> {
  return requestJson(path, {}, signal)
}

async function requestJson(path: string, init: RequestInit, signal?: AbortSignal): Promise<unknown> {
  if (!API_BASE_URL) {
    throw new ApiError('not-configured', 'כתובת שרת הניתוח לא הוגדרה (VITE_API_BASE_URL).')
  }

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: { ...init.headers, Accept: 'application/json' },
      signal,
    })
  } catch (error) {
    if (signal?.aborted) throw new ApiError('aborted', 'הבקשה בוטלה.')
    throw new ApiError('network', 'לא ניתן להתחבר לשרת הניתוח. יש לוודא שהשרת פועל ושהכתובת נכונה.', {
      technical: error instanceof Error ? error.message : undefined,
    })
  }

  let parsed: unknown = undefined
  let parseFailed = false
  try {
    parsed = await response.json()
  } catch {
    if (signal?.aborted) throw new ApiError('aborted', 'הבקשה בוטלה.')
    parseFailed = true
  }

  if (!response.ok) {
    const { message, technical } = httpErrorMessage(response.status, parsed)
    throw new ApiError('http', message, { status: response.status, technical })
  }
  if (parseFailed) {
    throw new ApiError('invalid-response', 'התשובה מהשרת אינה JSON תקין.', { status: response.status })
  }
  return parsed
}
