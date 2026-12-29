import type {
  AnalysisResponse,
  AnalysisSummary,
  EdgeType,
  InfluenceEntry,
  Leaning,
  Qbaf,
  QbafEdge,
  QbafEvidence,
  QbafIssue,
  QbafNode,
  QuoteStatus,
  Side,
} from '../types/qbaf'

/*
 * Validation of /api/analyze and /api/evaluate responses at the API boundary. Nothing reaches the
 * stores unless it passes. Structural problems (no root, an edge to a claim that is not there, a
 * score that is not a number) reject the whole response; an unrecognised vocabulary value is
 * mapped to its safe fallback (`unknown` side, `not_checked` quote) rather than guessed.
 *
 * Unknown extra fields are kept as received, so the qbaf can be sent back to /api/evaluate.
 */

export type ParseResult = { ok: true; value: AnalysisResponse } | { ok: false; problems: string[] }

const SIDES: readonly Side[] = ['plaintiff', 'defendant', 'court', 'unknown']
const QUOTE_STATUSES: readonly QuoteStatus[] = ['found', 'not_found', 'missing', 'not_checked']
const LEANINGS: readonly Leaning[] = ['plaintiff', 'defendant', 'undecided']
const EDGE_TYPES: readonly EdgeType[] = ['support', 'attack']

type Obj = Record<string, unknown>
const isObject = (value: unknown): value is Obj => typeof value === 'object' && value !== null && !Array.isArray(value)
const isString = (value: unknown): value is string => typeof value === 'string'
const isScore = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1
const isOffset = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0
const oneOf = <T extends string>(list: readonly T[], value: unknown, fallback: T): T =>
  (list as readonly unknown[]).includes(value) ? (value as T) : fallback
const strings = (value: unknown): string[] => (Array.isArray(value) ? value.filter(isString) : [])

function parseEvidence(raw: unknown): QbafEvidence {
  const evidence = isObject(raw) ? raw : {}
  const status = oneOf(QUOTE_STATUSES, evidence.quote_status, 'not_checked')
  const parsed: QbafEvidence = {
    ...evidence,
    quote_he: isString(evidence.quote_he) ? evidence.quote_he : '',
    quote_status: status,
  }
  // Offsets are trusted only as a pair of non-negative integers, start before end, on a found quote.
  delete parsed.start
  delete parsed.end
  if (status === 'found' && isOffset(evidence.start) && isOffset(evidence.end) && evidence.start < evidence.end) {
    parsed.start = evidence.start
    parsed.end = evidence.end
  }
  return parsed
}

function parseNode(raw: unknown, index: number, problems: string[]): QbafNode | null {
  if (!isObject(raw) || !isString(raw.id) || !raw.id.trim()) {
    problems.push(`nodes[${index}]: missing id`)
    return null
  }
  if (!isScore(raw.base_score) || !isScore(raw.final_score)) problems.push(`node ${raw.id}: base_score/final_score must be numbers between 0 and 1`)
  if (typeof raw.is_root !== 'boolean') problems.push(`node ${raw.id}: is_root must be a boolean`)
  return {
    ...raw,
    id: raw.id,
    side: oneOf(SIDES, raw.side, 'unknown'),
    claim_he: isString(raw.claim_he) ? raw.claim_he : '',
    ...(isString(raw.speaker_he) ? { speaker_he: raw.speaker_he } : {}),
    ...(isString(raw.strength_level) ? { strength_level: raw.strength_level } : {}),
    evidence: parseEvidence(raw.evidence),
    base_score: raw.base_score as number,
    final_score: raw.final_score as number,
    is_root: raw.is_root as boolean,
    unclear_reasons: strings(raw.unclear_reasons),
  }
}

function parseEdge(raw: unknown, index: number, nodeIds: Set<string>, problems: string[]): QbafEdge | null {
  if (!isObject(raw) || !isString(raw.source) || !isString(raw.target)) {
    problems.push(`edges[${index}]: missing source or target`)
    return null
  }
  if (!EDGE_TYPES.includes(raw.type as EdgeType)) problems.push(`edges[${index}]: type must be support or attack`)
  for (const end of [raw.source, raw.target]) if (!nodeIds.has(end)) problems.push(`edges[${index}]: unknown claim ${end}`)
  return {
    ...raw,
    id: isString(raw.id) ? raw.id : `${raw.source}->${raw.target}`,
    source: raw.source,
    target: raw.target,
    type: raw.type as EdgeType,
  }
}

function parseIssues(raw: unknown): QbafIssue[] {
  if (!Array.isArray(raw)) return []
  return raw.filter(isObject).map((issue) => ({
    ...issue,
    code: isString(issue.code) ? issue.code : 'unknown',
    severity: issue.severity === 'error' ? 'error' : 'warning',
    message_he: isString(issue.message_he) ? issue.message_he : '',
    node_ids: strings(issue.node_ids),
  }))
}

function parseQbaf(raw: unknown, problems: string[]): Qbaf | null {
  if (!isObject(raw)) {
    problems.push('qbaf is missing')
    return null
  }
  if (!Array.isArray(raw.nodes) || raw.nodes.length === 0) {
    problems.push('qbaf.nodes must be a non-empty list')
    return null
  }
  const nodes = raw.nodes.map((node, index) => parseNode(node, index, problems)).filter((node) => node !== null)
  const nodeIds = new Set(nodes.map((node) => node.id))
  if (nodeIds.size !== nodes.length) problems.push('qbaf.nodes contains duplicate ids')
  const edges = (Array.isArray(raw.edges) ? raw.edges : (problems.push('qbaf.edges must be a list'), []))
    .map((edge, index) => parseEdge(edge, index, nodeIds, problems))
    .filter((edge) => edge !== null)

  if (!isString(raw.root_id) || !nodeIds.has(raw.root_id)) problems.push('qbaf.root_id must name one of the nodes')
  else if (nodes.some((node) => node.is_root !== (node.id === raw.root_id))) problems.push('is_root does not match root_id')

  return {
    ...raw,
    root_id: raw.root_id as string,
    nodes,
    edges,
    semantics: isString(raw.semantics) ? raw.semantics : '',
    weights: isString(raw.weights) ? raw.weights : '',
    default_base_score: typeof raw.default_base_score === 'number' ? raw.default_base_score : NaN,
    is_dag: raw.is_dag === true,
    converged: raw.converged === true,
    issues: parseIssues(raw.issues),
    ...(Array.isArray(raw.case_numbers) ? { case_numbers: strings(raw.case_numbers) } : {}),
  }
}

function parseInfluence(raw: unknown): InfluenceEntry[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter((entry): entry is Obj => isObject(entry) && isString(entry.node_id) && typeof entry.effect === 'number')
    .map((entry) => ({
      node_id: entry.node_id as string,
      effect: entry.effect as number,
      direction: oneOf(['strengthens', 'weakens', 'none'] as const, entry.direction, 'none'),
      root_strength_without: typeof entry.root_strength_without === 'number' ? entry.root_strength_without : NaN,
      flips_leaning: entry.flips_leaning === true,
    }))
}

function parseSummary(raw: unknown, qbaf: Qbaf | null, problems: string[]): AnalysisSummary | null {
  if (!isObject(raw)) {
    problems.push('summary is missing')
    return null
  }
  if (!isScore(raw.root_strength)) problems.push('summary.root_strength must be a number between 0 and 1')
  if (qbaf && raw.root_id !== qbaf.root_id) problems.push('summary.root_id does not match qbaf.root_id')
  const counts = isObject(raw.counts) ? raw.counts : {}
  const count = (key: string) => (typeof counts[key] === 'number' ? (counts[key] as number) : 0)
  const weights = isObject(raw.weights) ? raw.weights : {}
  const comparison = isObject(weights.comparison) ? weights.comparison : null
  const entry = (value: unknown) => {
    const item = isObject(value) ? value : {}
    return { root_strength: typeof item.root_strength === 'number' ? item.root_strength : NaN, leaning: oneOf(LEANINGS, item.leaning, 'undecided') }
  }

  return {
    root_id: raw.root_id as string,
    root_strength: raw.root_strength as number,
    leaning: oneOf(LEANINGS, raw.leaning, 'undecided'),
    leaning_he: isString(raw.leaning_he) ? raw.leaning_he : '',
    counts: {
      claims: count('claims'), plaintiff: count('plaintiff'), defendant: count('defendant'), court: count('court'),
      unknown: count('unknown'), support: count('support'), attack: count('attack'),
    },
    top_influential: parseInfluence(raw.top_influential),
    top_is_tied: raw.top_is_tied === true,
    influence: parseInfluence(raw.influence),
    unclear: Array.isArray(raw.unclear)
      ? raw.unclear.filter((u): u is Obj => isObject(u) && isString(u.node_id)).map((u) => ({ node_id: u.node_id as string, reasons: strings(u.reasons) }))
      : [],
    issues: parseIssues(raw.issues),
    weights: {
      mode: isString(weights.mode) ? weights.mode : '',
      comparison: comparison
        ? { uniform: entry(comparison.uniform), levels: entry(comparison.levels), leaning_changed: comparison.leaning_changed === true }
        : null,
    },
    is_dag: raw.is_dag === true,
    converged: raw.converged === true,
  }
}

/** Validates a `{qbaf, summary}` response. */
export function parseAnalysisResponse(raw: unknown): ParseResult {
  const problems: string[] = []
  if (!isObject(raw)) return { ok: false, problems: ['response is not a JSON object'] }
  const qbaf = parseQbaf(raw.qbaf, problems)
  const summary = parseSummary(raw.summary, qbaf, problems)
  if (problems.length > 0 || !qbaf || !summary) return { ok: false, problems }
  return { ok: true, value: { qbaf, summary, ...(isString(raw.analysis_id) ? { analysis_id: raw.analysis_id } : {}) } }
}
