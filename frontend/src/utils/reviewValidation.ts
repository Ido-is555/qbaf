import type { ReviewEdge, ReviewIssue, ReviewSession } from '../types/review'
import { getEvidenceView, isDetached, rejectedClaimIds } from './reviewSelectors'

/*
 * Validation of the review draft, aligned with what the backend does with the same graph
 * (qbaf_analysis.clean_graph and check_structure):
 *
 * ERRORS block "אישור וחישוב מחדש". They are cases where the backend would refuse the request (422:
 * a removed root) or would silently compute a different graph from the one on screen (it drops
 * self-relations, relations to missing claims, invalid types, conflicting and duplicate pairs, and
 * keeps only the first of two claims with the same id). The reviewer fixes them; nothing is repaired
 * automatically.
 *
 * WARNINGS do not block: the backend computes the graph and reports them itself (relations out of
 * the root, cycles, disconnected claims, court or unknown sides, quotes).
 *
 * Pending review items are not graph errors and are not reported here.
 */
export function validateReview(session: ReviewSession): ReviewIssue[] {
  const { items, rootId } = session
  const issues: ReviewIssue[] = []
  const nodeById = new Map(items.claim.map((node) => [node.id, node]))
  const rejected = rejectedClaimIds(items)
  const activeNodes = items.claim.filter((node) => node.reviewStatus !== 'rejected')

  // ---- root
  const root = nodeById.get(rootId)
  if (!root) {
    issues.push({ code: 'root-missing', severity: 'error', tab: 'claim', entityId: rootId, message: `הטענה המרכזית (${rootId}) אינה קיימת בטיוטה.` })
  } else if (root.reviewStatus === 'rejected') {
    issues.push({ code: 'root-rejected', severity: 'error', tab: 'claim', entityId: rootId, message: 'הטענה המרכזית נדחתה. אי אפשר לחשב את הגרף בלעדיה; יש להחזיר אותה לסקירה.' })
  }

  // ---- claims
  const seen = new Set<string>()
  for (const node of items.claim) {
    if (seen.has(node.id)) {
      issues.push({ code: 'duplicate-claim-id', severity: 'error', tab: 'claim', entityId: node.id, message: `המזהה ${node.id} מופיע ביותר מטענה אחת. השרת ישמור רק את הראשונה.` })
    }
    seen.add(node.id)
  }
  for (const node of activeNodes) {
    if (!node.claim_he.trim()) {
      issues.push({ code: 'claim-text-required', severity: 'error', tab: 'claim', entityId: node.id, message: 'חסר נוסח לטענה.' })
    }
    if (node.side === 'court') {
      issues.push({ code: 'claim-court', severity: 'warning', tab: 'claim', entityId: node.id, message: 'הטענה מיוחסת לבית המשפט. לפי החוזה טענות בית המשפט אינן אמורות להופיע; אם היא תאושר, היא תיכלל בחישוב.' })
    } else if (node.side === 'unknown') {
      issues.push({ code: 'claim-side-unknown', severity: 'warning', tab: 'claim', entityId: node.id, message: 'לא ידוע איזה צד העלה את הטענה. ניתן לקבוע זאת בעריכה.' })
    }
    const evidence = getEvidenceView(session, node)
    if (!node.quote_he.trim()) {
      issues.push({ code: 'quote-missing', severity: 'warning', tab: 'evidence', entityId: node.id, message: 'לא סופק ציטוט מהמסמך לטענה.' })
    } else if (evidence.status === 'not_found') {
      issues.push({ code: 'quote-not-found', severity: 'warning', tab: 'evidence', entityId: node.id, message: 'הציטוט לא אותר בטקסט המסמך.' })
    } else if (evidence.status === 'edited') {
      issues.push({ code: 'quote-edited', severity: 'warning', tab: 'evidence', entityId: node.id, message: 'הציטוט נערך ועדיין לא נבדק מול המסמך. השרת יבדוק אותו בחישוב מחדש.' })
    }
  }

  // ---- relations
  const active: ReviewEdge[] = []
  const byPair = new Map<string, ReviewEdge>()
  for (const edge of items.relation) {
    if (edge.reviewStatus === 'rejected') continue
    if (isDetached(edge, rejected)) {
      issues.push({ code: 'relation-endpoint-rejected', severity: 'warning', tab: 'relation', entityId: edge.id, message: 'הקשר כולל טענה שנדחתה, ולכן יוסר מהחישוב יחד איתה.' })
      continue
    }
    const error = (code: ReviewIssue['code'], message: string) => issues.push({ code, severity: 'error', tab: 'relation', entityId: edge.id, message })
    const missing = [edge.source, edge.target].filter((id) => !nodeById.has(id))
    if (missing.length > 0) {
      error('relation-endpoint-missing', `הקשר מפנה לטענה שאינה קיימת (${missing.join(', ')}). השרת היה מסיר אותו.`)
      continue
    }
    if (edge.type !== 'support' && edge.type !== 'attack') {
      error('relation-type-invalid', 'סוג הקשר אינו תמיכה או התקפה.')
      continue
    }
    if (edge.source === edge.target) {
      error('relation-self', 'קשר של טענה אל עצמה אינו נתמך, והשרת היה מסיר אותו. יש לדחות או לערוך אותו.')
      continue
    }
    const pair = `${edge.source}\u0000${edge.target}`
    const other = byPair.get(pair)
    if (other) {
      error(
        other.type === edge.type ? 'relation-duplicate' : 'relation-conflict',
        other.type === edge.type
          ? `קשר זהה כבר קיים. השרת היה מתעלם מאחד מהם. יש לדחות אחד מהם.`
          : `קיים קשר נוסף בין אותן טענות באותו כיוון, מסוג אחר. השרת לא היה כולל אף אחד מהם בחישוב.`,
      )
      continue
    }
    byPair.set(pair, edge)
    active.push(edge)

    const warn = (code: ReviewIssue['code'], message: string) => issues.push({ code, severity: 'warning', tab: 'relation', entityId: edge.id, message })
    if (edge.source === rootId) warn('relation-from-root', 'הקשר יוצא מהטענה המרכזית. לפי החוזה אין קשרים כאלה; ייתכן שהכיוון הפוך.')
    const sides = [nodeById.get(edge.source)!.side, nodeById.get(edge.target)!.side]
    if (!sides.includes('unknown') && !sides.includes('court')) {
      if (edge.type === 'attack' && sides[0] === sides[1]) warn('relation-same-side-attack', 'טענה תוקפת טענה של אותו צד.')
      if (edge.type === 'support' && sides[0] !== sides[1]) warn('relation-cross-side-support', 'טענה תומכת בטענה של הצד השני.')
    }
  }

  for (const edge of relationsInCycles(active)) {
    issues.push({ code: 'relation-cycle', severity: 'warning', tab: 'relation', entityId: edge.id, message: 'הקשר הוא חלק ממעגל. השרת מחשב גרף עם מעגל בקירוב בלבד.' })
  }

  // ---- connectivity: claims that cannot influence the root claim
  if (root && root.reviewStatus !== 'rejected') {
    const incoming = new Map<string, string[]>()
    for (const edge of active) incoming.set(edge.target, [...(incoming.get(edge.target) ?? []), edge.source])
    const reaches = new Set([rootId])
    const queue = [rootId]
    while (queue.length > 0) {
      for (const source of incoming.get(queue.shift()!) ?? []) {
        if (!reaches.has(source)) {
          reaches.add(source)
          queue.push(source)
        }
      }
    }
    for (const node of activeNodes) {
      if (!reaches.has(node.id)) {
        issues.push({ code: 'claim-disconnected', severity: 'warning', tab: 'claim', entityId: node.id, message: 'הטענה אינה מחוברת לטענה המרכזית, ולכן לא תשפיע על התוצאה.' })
      }
    }
  }

  return issues
}

/** Relations on a directed cycle: both ends in the same strongly connected component (Tarjan). */
function relationsInCycles(edges: ReviewEdge[]): ReviewEdge[] {
  const adjacency = new Map<string, string[]>()
  for (const { source, target } of edges) {
    adjacency.set(source, [...(adjacency.get(source) ?? []), target])
    if (!adjacency.has(target)) adjacency.set(target, [])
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

  return edges.filter(({ source, target }) => component.get(source) === component.get(target))
}
