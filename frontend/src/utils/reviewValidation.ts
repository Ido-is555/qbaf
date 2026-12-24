import { ENTITY_DISPLAY, ENTITY_TYPES, PARTIES } from '../constants/reviewConfig'
import type { ReviewedRelation, ReviewIssue, ReviewItems } from '../types/review'

const numberFormat = new Intl.NumberFormat('he-IL')

/**
 * Validates a review draft. Errors block continuing to the graph; warnings flag what a reviewer
 * should look at. Self-relations and cycles are warnings: whether the graph allows them has not
 * been agreed (docs/review-integration.md), so they are neither assumed valid nor rejected.
 *
 * Rejected items are excluded from the final graph, so most rules only look at the rest.
 */
export function validateReview(items: ReviewItems): ReviewIssue[] {
  const issues: ReviewIssue[] = []
  const claimById = new Map(items.claim.map((claim) => [claim.id, claim]))

  // Unique IDs per entity type.
  for (const entityType of ENTITY_TYPES) {
    const seen = new Set<string>()
    for (const item of items[entityType]) {
      if (seen.has(item.id)) {
        issues.push({ code: 'duplicate-id', severity: 'error', entityType, entityId: item.id, message: `המזהה ${item.id} מופיע ${ENTITY_DISPLAY[entityType].moreThanOne}.` })
      }
      seen.add(item.id)
    }
  }

  for (const claim of items.claim) {
    if (claim.reviewStatus === 'rejected') continue
    if (!claim.text?.trim()) issues.push({ code: 'claim-text-required', severity: 'error', entityType: 'claim', entityId: claim.id, message: 'חסר נוסח לטענה.' })
    if (!PARTIES.includes(claim.party)) issues.push({ code: 'invalid-party', severity: 'error', entityType: 'claim', entityId: claim.id, message: 'שיוך הצד של הטענה אינו תקין. ניתן לבחור "שיוך לא ידוע".' })
  }

  for (const evidence of items.evidence) {
    if (evidence.reviewStatus === 'rejected') continue
    if (!evidence.description?.trim()) issues.push({ code: 'evidence-description-required', severity: 'error', entityType: 'evidence', entityId: evidence.id, message: 'חסר תיאור לראייה.' })
    if (!PARTIES.includes(evidence.party)) issues.push({ code: 'invalid-party', severity: 'error', entityType: 'evidence', entityId: evidence.id, message: 'שיוך הצד של הראייה אינו תקין. ניתן לבחור "שיוך לא ידוע".' })
    if (evidence.claimIds.length === 0) {
      issues.push({ code: 'evidence-without-claims', severity: 'warning', entityType: 'evidence', entityId: evidence.id, message: 'הראייה אינה משויכת לאף טענה.' })
    }
    for (const claimId of evidence.claimIds) {
      const claim = claimById.get(claimId)
      if (!claim) {
        issues.push({ code: 'evidence-claim-missing', severity: 'error', entityType: 'evidence', entityId: evidence.id, message: `הראייה משויכת לטענה ${claimId}, שאינה קיימת בניתוח זה.` })
      } else if (claim.reviewStatus === 'rejected') {
        issues.push({ code: 'evidence-claim-rejected', severity: 'warning', entityType: 'evidence', entityId: evidence.id, message: `הראייה משויכת לטענה ${claimId}, שנדחתה. השיוך לא ייכלל בגרף.` })
      }
    }
  }

  const active = items.relation.filter((relation) => relation.reviewStatus !== 'rejected')
  const byKey = new Map<string, ReviewedRelation>()
  const byPair = new Map<string, ReviewedRelation>()
  for (const relation of active) {
    if (relation.type !== 'support' && relation.type !== 'attack') {
      issues.push({ code: 'relation-type-invalid', severity: 'error', entityType: 'relation', entityId: relation.id, message: 'סוג הקשר אינו תמיכה או התקפה. יש לבחור סוג קשר.' })
    }
    const endpoints = [relation.sourceClaimId, relation.targetClaimId]
    const missing = endpoints.filter((id) => !claimById.has(id))
    const rejected = endpoints.filter((id) => claimById.get(id)?.reviewStatus === 'rejected')
    if (missing.length > 0) {
      issues.push({ code: 'relation-endpoint-missing', severity: 'error', entityType: 'relation', entityId: relation.id, message: `הקשר מפנה לטענה שאינה קיימת בניתוח זה (${missing.join(', ')}).` })
    }
    if (rejected.length > 0) {
      issues.push({ code: 'relation-endpoint-rejected', severity: 'error', entityType: 'relation', entityId: relation.id, message: 'הקשר כולל טענה שנדחתה. טענה שנדחתה אינה יכולה להשתתף בגרף; יש לדחות את הקשר או לשנות אותו.' })
    }
    if (relation.sourceClaimId === relation.targetClaimId) {
      issues.push({ code: 'relation-self', severity: 'warning', entityType: 'relation', entityId: relation.id, message: 'הקשר מחבר טענה לעצמה. יש לוודא שזו כוונת הסקירה.' })
    }

    const key = `${relation.sourceClaimId}\u0000${relation.targetClaimId}\u0000${relation.type}`
    const pair = `${relation.sourceClaimId}\u0000${relation.targetClaimId}`
    if (byKey.has(key)) {
      issues.push({ code: 'relation-duplicate', severity: 'error', entityType: 'relation', entityId: relation.id, message: `קשר זהה כבר קיים (${byKey.get(key)!.id}).` })
    } else if (byPair.has(pair)) {
      issues.push({ code: 'relation-conflict', severity: 'warning', entityType: 'relation', entityId: relation.id, message: `קיים קשר נוסף באותו כיוון בין אותן טענות, מסוג שונה (${byPair.get(pair)!.id}).` })
    }
    byKey.set(key, relation)
    if (!byPair.has(pair)) byPair.set(pair, relation)
  }

  for (const relation of relationsInCycles(active)) {
    issues.push({ code: 'relation-cycle', severity: 'warning', entityType: 'relation', entityId: relation.id, message: 'הקשר הוא חלק ממעגל של קשרים. יש לוודא שהמעגל משקף את פסק הדין.' })
  }

  for (const entityType of ENTITY_TYPES) {
    const pending = items[entityType].filter((item) => item.reviewStatus === 'pending')
    if (pending.length > 0) {
      issues.push({
        code: 'pending-items',
        severity: 'error',
        entityType,
        entityId: pending[0].id,
        message: ENTITY_DISPLAY[entityType].pending(numberFormat.format(pending.length)),
      })
    }
  }

  return issues
}

/**
 * Relations that lie on a directed cycle (excluding self-relations, reported separately): those
 * whose endpoints fall in the same strongly connected component (Tarjan's algorithm).
 */
function relationsInCycles(relations: ReviewedRelation[]): ReviewedRelation[] {
  const edges = relations.filter((relation) => relation.sourceClaimId !== relation.targetClaimId)
  const adjacency = new Map<string, string[]>()
  for (const { sourceClaimId, targetClaimId } of edges) {
    adjacency.set(sourceClaimId, [...(adjacency.get(sourceClaimId) ?? []), targetClaimId])
    if (!adjacency.has(targetClaimId)) adjacency.set(targetClaimId, [])
  }

  const index = new Map<string, number>()
  const low = new Map<string, number>()
  const component = new Map<string, number>()
  const stack: string[] = []
  const onStack = new Set<string>()
  let counter = 0
  let components = 0

  const visit = (node: string) => {
    index.set(node, counter)
    low.set(node, counter)
    counter += 1
    stack.push(node)
    onStack.add(node)
    for (const next of adjacency.get(node) ?? []) {
      if (!index.has(next)) {
        visit(next)
        low.set(node, Math.min(low.get(node)!, low.get(next)!))
      } else if (onStack.has(next)) {
        low.set(node, Math.min(low.get(node)!, index.get(next)!))
      }
    }
    if (low.get(node) === index.get(node)) {
      let member: string
      do {
        member = stack.pop()!
        onStack.delete(member)
        component.set(member, components)
      } while (member !== node)
      components += 1
    }
  }
  for (const node of adjacency.keys()) if (!index.has(node)) visit(node)

  return edges.filter(({ sourceClaimId, targetClaimId }) => component.get(sourceClaimId) === component.get(targetClaimId))
}
