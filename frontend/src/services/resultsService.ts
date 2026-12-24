import type { ExtractionResult } from '../types/argumentation'
import type { ReviewSubmission } from '../types/review'
import { AnalysisBackendUnavailableError } from './analysisService'

/*
 * PROVISIONAL integration boundary for analysis results and their human review.
 *
 * Nothing here has an agreed contract, so this module makes no network calls:
 *   - Loading results. A completed execution does not by itself guarantee reviewable results, so
 *     results count as available only once an extraction for that analysis has actually been
 *     received (stores/reviewStore.ts). The Agent Center and the Review page share that rule.
 *   - Saving the review draft, and submitting the approved review.
 *   - Confirmation that graph construction can proceed, which only a server-side submission can
 *     give. Until then "continue to graph" stays disabled.
 * Once agreed: implement the functions below (mapping payloads onto types/argumentation.ts and
 * passing only user-safe text), set the flags to true, and hand loaded results to
 * useReviewStore.getState().receiveExtraction(). See docs/review-integration.md.
 */

/** Whether extraction results can be loaded from the backend. */
export const RESULTS_BACKEND_AVAILABLE = false

/** Whether review drafts can be saved, and approved reviews submitted, on the server. */
export const REVIEW_PERSISTENCE_AVAILABLE = false

/** Loads the extraction result of one analysis. Not implemented until the contract exists. */
export async function fetchExtractionResults(analysisId: string): Promise<ExtractionResult> {
  void analysisId
  throw new AnalysisBackendUnavailableError()
}

/** Saves the review draft on the server. Not implemented until the contract exists. */
export async function saveReviewDraft(submission: ReviewSubmission): Promise<never> {
  void submission
  throw new AnalysisBackendUnavailableError()
}

/**
 * Submits the approved review. The response is expected to confirm whether graph construction can
 * proceed. Not implemented until the contract exists.
 */
export async function submitReview(submission: ReviewSubmission): Promise<never> {
  void submission
  throw new AnalysisBackendUnavailableError()
}
