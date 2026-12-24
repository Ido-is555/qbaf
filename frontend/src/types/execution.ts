/*
 * PROVISIONAL frontend presentation models for analysis execution.
 *
 * The backend's agent definitions, statuses, events and transport have not been agreed. These types
 * describe what the UI can display; a future adapter in services/executionService.ts will map the
 * real backend payloads onto them. See docs/agent-execution-integration.md.
 */

/** UI-level agent status. `unknown` is the safe target for statuses the UI does not recognise. */
export type AgentStatus = 'pending' | 'running' | 'completed' | 'failed' | 'blocked' | 'unknown'

/** UI-level overall analysis status. */
export type AnalysisRunStatus = 'queued' | 'running' | 'completed' | 'failed' | 'unknown'

/** Error text that is safe to show to users. Never stack traces, prompts or raw logs. */
export interface UserSafeError {
  message: string
}

export interface AgentExecution {
  /** Stable identifier as supplied by the backend. */
  id: string
  name: string
  role?: string
  status: AgentStatus
  /** Identifiers of agents this one depends on. Only shown when supplied; never inferred. */
  dependsOn?: string[]
  /** 0..1, only when the backend reports it for this agent. */
  progress?: number
  /** ISO 8601 timestamps. */
  startedAt?: string
  completedAt?: string
  outputSummary?: string
  error?: UserSafeError
}

export type ActivityEventType =
  | 'agent-started'
  | 'agent-completed'
  | 'agent-failed'
  | 'analysis-status-changed'

export interface ActivityEvent {
  id: string
  type: ActivityEventType
  /** ISO 8601; omitted when the backend does not supply one. */
  at?: string
  agentId?: string
  /** For `analysis-status-changed`. */
  status?: AnalysisRunStatus
  /** Optional user-safe detail. */
  message?: string
}

/** Everything the UI knows about one analysis run at a point in time. */
export interface ExecutionSnapshot {
  /** Identifier issued by the backend when it accepted the analysis. */
  analysisId: string
  /**
   * Optional, monotonically increasing version of this snapshot. When present, older snapshots
   * of the same analysis are discarded.
   */
  revision?: number
  status: AnalysisRunStatus
  /** Backend-reported overall progress, 0..1. Absent when not reported. */
  progress?: number
  /** Current stage as described by the backend. */
  stage?: string
  startedAt?: string
  completedAt?: string
  /** `null` when agent definitions have not been reported; `[]` when reported as none. */
  agents: AgentExecution[] | null
  events: ActivityEvent[]
}

export interface AgentStats {
  total: number
  completed: number
  running: number
  pending: number
  blocked: number
  failed: number
  unknown: number
}

export type OverallProgress =
  | { kind: 'reported'; value: number }
  | { kind: 'complete' }
  | { kind: 'unknown' }
