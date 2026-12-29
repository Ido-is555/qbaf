import { API_PATHS } from '../constants/apiConfig'
import type { CaseRecord, SavedAnalysis } from '../types/library'
import type { AnalysisResponse } from '../types/qbaf'
import { parseAnalysisResponse } from '../utils/qbafParse'
import { ApiError, getJson } from './apiClient'

/* The local database: the ruling catalog and saved analyses (poc/backend/cases_api.py). */

type Obj = Record<string, unknown>
const isObject = (value: unknown): value is Obj => typeof value === 'object' && value !== null

function invalid(technical: string): ApiError {
  return new ApiError('invalid-response', 'התשובה מהמאגר אינה במבנה המתועד, ולכן לא ניתן להציג אותה.', { technical })
}

/** Reads `{[key]: [...]}` whose records all have a string id. */
async function getList<T>(path: string, key: string, signal?: AbortSignal): Promise<T[]> {
  const raw = await getJson(path, signal)
  const list = isObject(raw) ? raw[key] : undefined
  if (!Array.isArray(list) || !list.every((item) => isObject(item) && typeof item.id === 'string')) throw invalid(`${key} must be a list`)
  return list as T[]
}

export const listCases = (signal?: AbortSignal) => getList<CaseRecord>(API_PATHS.cases, 'cases', signal)

export const listAnalyses = (signal?: AbortSignal) => getList<SavedAnalysis>(API_PATHS.analyses, 'analyses', signal)

/** The approved text of a ruling. The server refuses (403) when it is not approved. */
export async function getCaseText(id: string): Promise<{ filename: string; text: string }> {
  const raw = await getJson(`${API_PATHS.cases}/${encodeURIComponent(id)}/text`)
  if (!isObject(raw) || typeof raw.filename !== 'string' || typeof raw.text !== 'string') throw invalid('filename and text are required')
  return { filename: raw.filename, text: raw.text }
}

export interface OpenedAnalysis {
  filename: string
  /** Empty for results loaded from a file, which carry no text. */
  sourceText: string
  createdAt: string
  reviewedAt: string | null
  result: AnalysisResponse
}

export async function getSavedAnalysis(id: string): Promise<OpenedAnalysis> {
  const raw = await getJson(`${API_PATHS.analyses}/${encodeURIComponent(id)}`)
  if (!isObject(raw) || typeof raw.filename !== 'string' || typeof raw.source_text !== 'string' || typeof raw.created_at !== 'string') {
    throw invalid('filename, source_text and created_at are required')
  }
  const parsed = parseAnalysisResponse(raw.result)
  if (!parsed.ok) throw invalid(parsed.problems.slice(0, 10).join('; '))
  return {
    filename: raw.filename,
    sourceText: raw.source_text,
    createdAt: raw.created_at,
    reviewedAt: typeof raw.reviewed_at === 'string' ? raw.reviewed_at : null,
    result: parsed.value,
  }
}
