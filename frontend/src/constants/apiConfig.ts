/**
 * Base URL of the analysis backend, from VITE_API_BASE_URL (see .env.example). During local
 * development it defaults to the backend's development address; a production build has no default,
 * so a missing setting is reported instead of calling a guessed host.
 */
export const API_BASE_URL: string | null =
  import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, '') || (import.meta.env.DEV ? 'http://localhost:8000' : null)

export const API_PATHS = {
  analyze: '/api/analyze',
  evaluate: '/api/evaluate',
  cases: '/api/cases',
  analyses: '/api/analyses',
} as const

/**
 * Backend rules that the frontend checks before sending, so the user learns about them early.
 * Both come from poc/backend (main.py, llm_extractor.py); the server remains the authority.
 */
export const ANALYZE_MIN_TEXT_LENGTH = 30
/** The extractor reads only this many characters of the text (llm_extractor.extract_qbaf_from_text). */
export const EXTRACTOR_MAX_CHARS = 35_000
