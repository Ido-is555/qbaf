import type {
  ActivityEvent,
  AgentExecution,
  AgentStats,
  AgentStatus,
  AnalysisRunStatus,
  ExecutionSnapshot,
  OverallProgress,
} from '../types/execution'

const AGENT_STATUSES: readonly AgentStatus[] = ['pending', 'running', 'completed', 'failed', 'blocked']
const RUN_STATUSES: readonly AnalysisRunStatus[] = ['queued', 'running', 'completed', 'failed']

/**
 * Maps a raw status string onto the UI model. Unrecognised values become `unknown` instead of
 * breaking the UI. The real backend vocabulary still has to be agreed; extend the mapping then.
 */
export function normalizeAgentStatus(raw: unknown): AgentStatus {
  const value = typeof raw === 'string' ? raw.trim().toLowerCase() : ''
  return (AGENT_STATUSES as readonly string[]).includes(value) ? (value as AgentStatus) : 'unknown'
}

export function normalizeRunStatus(raw: unknown): AnalysisRunStatus {
  const value = typeof raw === 'string' ? raw.trim().toLowerCase() : ''
  return (RUN_STATUSES as readonly string[]).includes(value) ? (value as AnalysisRunStatus) : 'unknown'
}

/** Counts agents by status. Returns null when agent definitions have not been reported. */
export function getAgentStats(agents: AgentExecution[] | null): AgentStats | null {
  if (!agents) return null
  const stats: AgentStats = { total: agents.length, completed: 0, running: 0, pending: 0, blocked: 0, failed: 0, unknown: 0 }
  for (const agent of agents) stats[agent.status] += 1
  return stats
}

const isFraction = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1

/**
 * Overall progress, as the backend reports it. Never derived from the share of completed agents:
 * agents differ in duration, so that ratio is not an estimate of how much work is done.
 */
export function getOverallProgress(snapshot: ExecutionSnapshot): OverallProgress {
  if (snapshot.status === 'completed') return { kind: 'complete' }
  if (isFraction(snapshot.progress)) return { kind: 'reported', value: snapshot.progress }
  return { kind: 'unknown' }
}

/** Agent progress, only when supplied as a valid fraction. */
export function getAgentProgress(agent: AgentExecution): number | null {
  return isFraction(agent.progress) ? agent.progress : null
}

/**
 * How long an agent has run (still running) or ran (completed). Null for agents that have not
 * started, or whose timestamps are missing or invalid.
 */
export function getAgentDuration(agent: AgentExecution, now: number): number | null {
  if (agent.status !== 'running' && !agent.completedAt) return null
  return getDuration(agent.startedAt, agent.completedAt, now)
}

/** Whether an agent has any detail beyond what its card already shows. */
export function hasAgentDetails(agent: AgentExecution): boolean {
  return Boolean(
    agent.role ||
      agent.dependsOn?.length ||
      agent.startedAt ||
      agent.completedAt ||
      agent.outputSummary ||
      agent.error,
  )
}

export type EventOrder = 'newest-first' | 'as-received'

/**
 * Activity events for display, newest first when that order can be determined reliably: every event
 * carries a valid timestamp. Ties keep the later-received event first. Otherwise the events keep
 * the order in which they were received, since that order is not guaranteed to be chronological
 * and reversing it could mislead. Always returns a new array; the events themselves are untouched.
 */
export function orderActivityEvents(events: readonly ActivityEvent[]): { events: ActivityEvent[]; order: EventOrder } {
  const times = events.map((event) => parseTimestamp(event.at))
  if (times.some((time) => time === null)) return { events: [...events], order: 'as-received' }
  const ordered = events
    .map((event, index) => ({ event, index, time: times[index] as number }))
    .sort((a, b) => b.time - a.time || b.index - a.index)
    .map(({ event }) => event)
  return { events: ordered, order: 'newest-first' }
}

export type ReviewReadiness =
  | { canContinue: true }
  | { canContinue: false; reason: 'not-completed' | 'results-unconfirmed' }

/**
 * Whether "continue to review" may be offered. A completed execution does not by itself guarantee
 * that reviewable results exist, so both are required: the analysis is completed AND the backend
 * has confirmed that its results are available for review.
 */
export function getReviewReadiness(snapshot: ExecutionSnapshot | null, resultsAvailable: boolean): ReviewReadiness {
  if (snapshot?.status !== 'completed') return { canContinue: false, reason: 'not-completed' }
  if (!resultsAvailable) return { canContinue: false, reason: 'results-unconfirmed' }
  return { canContinue: true }
}

/** Milliseconds parsed from an ISO timestamp, or null when absent or invalid. */
export function parseTimestamp(iso: string | undefined): number | null {
  if (!iso) return null
  const ms = Date.parse(iso)
  return Number.isNaN(ms) ? null : ms
}

/**
 * Duration between a start and an end. With no end, measures up to `now` (for something still
 * running). Null when the start is unknown or the result would be negative.
 */
export function getDuration(startedAt: string | undefined, completedAt: string | undefined, now: number): number | null {
  const start = parseTimestamp(startedAt)
  if (start === null) return null
  const end = completedAt === undefined ? now : parseTimestamp(completedAt)
  if (end === null || end < start) return null
  return end - start
}
