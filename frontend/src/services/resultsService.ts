/*
 * PROVISIONAL integration boundary for analysis results.
 *
 * A completed execution does not guarantee that reviewable results exist (results may still be
 * stored, may be partial, or may have failed to persist). How the frontend learns that the results
 * of an analysis are ready for the Review page is not part of any agreed contract, so availability
 * can never be confirmed today and "continue to review" stays disabled. Once agreed, implement this
 * from the real signal (a field on the execution payload, a results endpoint, or other).
 * See docs/agent-execution-integration.md.
 */

/** Whether the backend has confirmed that the analysis has results available for review. */
export function areReviewResultsAvailable(analysisId: string): boolean {
  void analysisId
  return false
}
