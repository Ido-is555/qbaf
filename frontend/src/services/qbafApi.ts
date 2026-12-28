import { API_PATHS } from '../constants/apiConfig'
import type { AnalysisResponse, AnalyzeRequest, EvaluateRequest } from '../types/qbaf'
import { parseAnalysisResponse } from '../utils/qbafParse'
import { ApiError, postJson } from './apiClient'

/*
 * The two documented endpoints of the analysis backend (poc/backend/CONTRACT.md). Both are
 * synchronous: one request, one `{qbaf, summary}` response, with no progress reporting. Responses
 * are validated before they are returned.
 */

async function request(path: string, body: unknown, signal?: AbortSignal): Promise<AnalysisResponse> {
  const raw = await postJson(path, body, signal)
  const parsed = parseAnalysisResponse(raw)
  if (!parsed.ok) {
    throw new ApiError('invalid-response', 'התשובה מהשרת אינה במבנה המתועד, ולכן לא ניתן להשתמש בה.', {
      technical: parsed.problems.slice(0, 10).join('; '),
    })
  }
  return parsed.value
}

/** Extraction with the language model, then DF-QuAD on the extracted graph (server side). */
export function analyzeDocument(body: AnalyzeRequest, signal?: AbortSignal): Promise<AnalysisResponse> {
  return request(API_PATHS.analyze, body, signal)
}

/** Recomputes the reviewed graph. No language model is involved. */
export function evaluateReview(body: EvaluateRequest, signal?: AbortSignal): Promise<AnalysisResponse> {
  return request(API_PATHS.evaluate, body, signal)
}
