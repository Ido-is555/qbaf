import type { EvaluateRequest } from '../types/qbaf'
import type { ReviewSession } from '../types/review'
import { findOriginalEdge, findOriginalNode } from './reviewChanges'
import { isDetached, rejectedClaimIds } from './reviewSelectors'

/**
 * The /api/evaluate body for a review: "the qbaf as received, with the corrections"
 * (CONTRACT.md).
 *
 * - The received qbaf is the base, so fields the frontend does not show are sent back unchanged.
 *   That includes `issues`, from which the backend carries over reports about data it had dropped.
 * - Each claim keeps its received fields; only claim_he, side and evidence.quote_he change. When the
 *   quote changed, its old status and position are dropped, because the backend checks it again
 *   against `source_text`.
 * - Rejected claims stay in `nodes` and are listed in `removed_ids`; the backend removes them and
 *   their relations. The root claim is never in `removed_ids` (validation blocks that).
 * - Rejected relations are left out. So are relations of rejected claims, which the backend would
 *   remove anyway, so the payload matches what the reviewer sees.
 * - Edge ids are assigned by the backend (`source->target`); a relation whose ends changed is sent
 *   without its old id. Review metadata (status, origin) is never sent.
 * - `weights` is omitted: the backend default (`uniform`) applies.
 */
export function buildEvaluateRequest(session: ReviewSession): EvaluateRequest {
  const { original, items, rootId, sourceText } = session
  const rejected = rejectedClaimIds(items)

  const nodes = items.claim.map((node) => {
    const received = findOriginalNode(session, node)
    const base: Record<string, unknown> = received ? structuredClone(received) : {}
    const receivedEvidence = received ? structuredClone(received.evidence) : {}
    const quoteChanged = !received || received.evidence.quote_he !== node.quote_he
    const evidence: Record<string, unknown> = { ...receivedEvidence, quote_he: node.quote_he }
    if (quoteChanged) {
      delete evidence.quote_status
      delete evidence.start
      delete evidence.end
    }
    return { ...base, id: node.id, side: node.side, claim_he: node.claim_he, evidence }
  })

  const edges = items.relation
    .filter((edge) => edge.reviewStatus !== 'rejected' && !isDetached(edge, rejected))
    .map((edge) => {
      const received = findOriginalEdge(session, edge)
      const base: Record<string, unknown> = received ? structuredClone(received) : {}
      if (!received || received.source !== edge.source || received.target !== edge.target) delete base.id
      return { ...base, source: edge.source, target: edge.target, type: edge.type }
    })

  return {
    qbaf: { ...structuredClone(original.qbaf), root_id: rootId, nodes, edges },
    source_text: sourceText,
    removed_ids: [...rejected].filter((id) => id !== rootId),
    ...(original.analysis_id ? { analysis_id: original.analysis_id } : {}),
  }
}
