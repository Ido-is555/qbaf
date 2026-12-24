import type { ExecutionSnapshot } from '../types/execution'
import { AnalysisBackendUnavailableError } from './analysisService'

/*
 * PROVISIONAL integration boundary for receiving analysis execution updates.
 *
 * The transport (polling, Server-Sent Events, WebSocket or other), the payload schema and the
 * agent vocabulary have not been agreed, so this module makes no network calls. Once they are:
 *   1. implement subscribeToExecution() with the agreed transport;
 *   2. map each payload onto ExecutionSnapshot (utils/agentExecution.ts has status normalisers),
 *      keeping only user-safe text: no prompts, model reasoning, stack traces or raw logs;
 *   3. set EXECUTION_UPDATES_AVAILABLE to true.
 * The store and components do not need to change. See docs/agent-execution-integration.md.
 */

export const EXECUTION_UPDATES_AVAILABLE = false

export interface ExecutionSubscriptionHandlers {
  onSnapshot: (snapshot: ExecutionSnapshot) => void
  onError: (error: Error) => void
}

export type Unsubscribe = () => void

/** Starts receiving execution updates for one analysis. Not implemented until the contract exists. */
export function subscribeToExecution(
  analysisId: string,
  handlers: ExecutionSubscriptionHandlers,
): Unsubscribe {
  void analysisId
  void handlers
  throw new AnalysisBackendUnavailableError()
}
