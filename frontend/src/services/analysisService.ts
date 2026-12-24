import type { AnalysisSubmission } from '../types/analysis'

/*
 * Integration boundary for the analysis backend.
 *
 * No endpoint, request or response schema has been agreed yet, so this module makes no network
 * calls. See docs/analysis-api-integration.md for the open questions and proposals. Once the
 * contract is agreed, implement startAnalysis() here and set ANALYSIS_BACKEND_AVAILABLE to true;
 * components do not need to change.
 */

export const ANALYSIS_BACKEND_AVAILABLE = false

export class AnalysisBackendUnavailableError extends Error {
  constructor() {
    super('The analysis backend has not been connected yet.')
    this.name = 'AnalysisBackendUnavailableError'
  }
}

/** Submits a validated document for analysis. Not implemented until the API contract exists. */
export async function startAnalysis(submission: AnalysisSubmission): Promise<never> {
  void submission
  throw new AnalysisBackendUnavailableError()
}
