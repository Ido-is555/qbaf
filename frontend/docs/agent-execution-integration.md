# Agent execution integration: what the Agent Center needs from the backend

Status: **draft for team discussion.** Nothing in this document is an agreed API contract.
Related: [analysis-api-integration.md](./analysis-api-integration.md) (starting an analysis).

The Agent Center (`/analysis/agents`) monitors the AI agents that analyse a judgment. The real
agent architecture (which agents exist, their order and dependencies) and the way execution updates
reach the browser have not been decided. The frontend is therefore built as a generic, data-driven
view over a provisional model, and it shows no execution data until a real backend supplies it.

## Confirmed (current frontend behaviour)

- No analysis can be started yet (`ANALYSIS_BACKEND_AVAILABLE = false` in
  `src/services/analysisService.ts`), so the Agent Center shows one of two honest states:
  - no document selected: an empty state with a link to `/analysis/new`;
  - a document selected locally: its name and validation status, marked "not submitted", and an
    explanation that the analysis has not started.
- No API endpoint, transport or schema is assumed. `src/services/executionService.ts` defines the
  boundary (`subscribeToExecution`) but makes no network calls; `EXECUTION_UPDATES_AVAILABLE` is
  `false`.
- No agents, IDs, timestamps, progress values, events or results are generated on the client.
  Cancellation and retry controls are deliberately absent.
- The locally selected document (`src/stores/analysisStore.ts`) and the submitted analysis
  (`src/stores/executionStore.ts`) are separate. The execution store is keyed by the analysis ID
  issued by the backend and is not persisted.

## Provisional frontend model (not a backend contract)

Defined in `src/types/execution.ts`. A future adapter maps the real payloads onto it.

| Concept | Frontend model | Notes |
|---|---|---|
| Execution snapshot | `ExecutionSnapshot` | `analysisId`, optional `revision`, `status`, optional `progress` (0..1), `stage`, `startedAt`, `completedAt`, `agents`, `events` |
| Agent definitions | `agents: AgentExecution[] \| null` | `null` = not reported (shown as unknown, never as zero); `[]` = reported as none |
| Agent | `AgentExecution` | `id`, `name`, optional `role`, `status`, `dependsOn`, `progress`, `startedAt`, `completedAt`, `outputSummary`, `error` |
| Agent status | `pending`, `running`, `completed`, `failed`, `blocked`, `unknown` | `unknown` is where unrecognised values go (`normalizeAgentStatus`) |
| Analysis status | `queued`, `running`, `completed`, `failed`, `unknown` | `normalizeRunStatus` |
| Activity event | `ActivityEvent` | `agent-started`, `agent-completed`, `agent-failed`, `analysis-status-changed`; optional `at`, `agentId`, `status`, `message` |
| Error | `UserSafeError { message }` | Text safe to show to users only |

Display rules built on this model:

- **Order and dependencies** are shown exactly as supplied. The UI never infers execution order or
  dependencies, and says so. Parallel execution shows as several agents running at once.
- **Overall progress** is shown only when the backend reports it (or the analysis is completed).
  Otherwise the UI says that progress was not reported, with no bar or percentage. The share of
  completed agents is shown separately ("3 מתוך 7 סוכנים הושלמו") and is never used as a progress
  estimate, because agents differ in duration.
- **Timestamps and durations** appear only when supplied and valid.
- **Stale updates**: a snapshot whose `analysisId` differs from the tracked analysis is discarded.
  When snapshots carry `revision`, one that is not newer than the current one is discarded too.
- **Safety**: all text is rendered as plain text. The adapter must pass only user-safe content:
  no internal prompts, hidden model reasoning, secrets, stack traces or raw logs.
- **Activity log order**: newest first, but only when every event carries a valid timestamp (ties
  keep the later-received event first). If any timestamp is missing or invalid, events keep the
  order in which they were received, and the log says which order is shown. Events are never
  modified; ordering works on a copy.
- **Agent counts**: one tile per status (completed, running, pending, blocked, failed), so pending
  and blocked agents are never combined. Agents with an unrecognised status get their own tile when
  present and are never counted as pending.
- **Continue to review** requires both a `completed` analysis **and** reviewable results
  (`getReviewReadiness` in `src/utils/agentExecution.ts`). Completion alone does not guarantee
  results: they count as available only once the extraction for that analysis has actually been
  received (`src/stores/reviewStore.ts`), the same rule the Review page uses. Results cannot be
  loaded yet (`src/services/resultsService.ts`), so the action stays disabled, with a note that
  the results have not been received. See [review-integration.md](./review-integration.md).

## Information required from the backend team

1. **Agent definitions and stable IDs.** The list of agents for an analysis, each with an ID that
   is stable across updates (and ideally across analyses). Is the list fixed, or can it differ per
   analysis? Is it known when the analysis starts, or discovered as it runs?
2. **Roles and display names.** A Hebrew display name and a short role description for each agent,
   or IDs the frontend maps to Hebrew text.
3. **Execution dependencies.** Whether agents have dependencies or groups (stages), how they are
   expressed (for example a `dependsOn` list of IDs), and whether agents run in parallel.
4. **Execution status values.** The exact agent and analysis status vocabularies, including any
   states beyond the provisional ones (for example cancelled, skipped, retrying), and what "blocked"
   means if it exists.
5. **Analysis lifecycle.** How an analysis is identified (the ID returned on submission), its
   states from submission to completion, whether it can be resumed after a page reload, and how
   long its execution data is retained.
6. **Progress semantics.** Whether overall and per-agent progress is reported, its range and
   meaning (work done, steps completed, time estimate), and whether it can decrease.
7. **Event delivery mechanism.** Polling, Server-Sent Events, WebSocket or other; full snapshots
   or incremental events; ordering guarantees; whether each update carries a revision or sequence
   number; and how a client catches up after reconnecting.
8. **Error format.** The structure of agent and analysis errors, which parts are safe to show to
   users, and stable error codes so the UI can map them to Hebrew messages.
9. **Output schemas.** What each agent produces (claims, evidence, relations, QBAF strengths), what
   short summary is suitable for the Agent Center, and where full results are fetched for the
   Review, Graph, Evidence and Summary pages.
10. **Retry and cancellation capabilities.** Whether a failed agent or a whole analysis can be
    retried or cancelled, by whom, and through which operation. The UI will add these controls only
    once they are supported.
11. **Timestamps.** Format (ISO 8601 with time zone is assumed) and which events carry them. The
    activity log can show newest events first only when every event has one.
12. **Result availability for review.** How the frontend learns that a completed analysis has
    results ready for the Review page (for example a flag on the execution payload, a separate
    results status, or the results endpoint itself), whether results can be partial, and whether a
    completed analysis can end without reviewable results. Until this is agreed, "continue to
    review" stays disabled even for completed analyses.

## Frontend changes once the contract is agreed

- Implement `subscribeToExecution()` in `src/services/executionService.ts` with the agreed
  transport, including an adapter from the payload to `ExecutionSnapshot` (status mapping, safe
  error text) and set `EXECUTION_UPDATES_AVAILABLE` to `true`.
- After `startAnalysis()` returns an analysis ID, call
  `useExecutionStore.getState().trackAnalysis({ analysisId, submittedDocumentName })`, then
  navigate to the Agent Center.
- Implement result loading in `src/services/resultsService.ts` (see
  [review-integration.md](./review-integration.md)); "continue to review" then follows from it.
- Extend the status vocabularies in `src/types/execution.ts` and `src/constants/agentConfig.ts`
  to match the agreed values.
