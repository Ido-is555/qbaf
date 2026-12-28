# Agent Center and the synchronous analysis API

`POST /api/analyze` is synchronous: one request, one `{qbaf, summary}` response. It reports no
agents, stages, progress or events. The Agent Center (`/analysis/agents`) therefore shows only what is
actually known, and invents nothing.

## What the page shows

- **The current analysis**
  - document name;
  - the **local** run id (generated in the browser; the backend issues none);
  - when the request was sent;
  - how long it has been waiting, or how long it took. Both are measured with this computer's clock.
- **Status**: `בניתוח` (request in flight), `הושלם`, `נכשל` or `בוטל`.
  - While waiting, there is no percentage or progress bar. A note explains that the server reports
    no stages or progress, and "ביטול הבקשה" is offered.
- **Errors**: the backend's own Hebrew `detail`, the status code and, if relevant, technical
  details. "ניסיון חוזר" resends the same text.
- **Extraction results**, from the response itself, before review:
  - counts of claims, support and attack relations, and server notes;
  - claims per side;
  - quote check results;
  - the root claim's text.
  - Scores are not shown here: they belong to the unreviewed extraction.
- **Request log** ("יומן הבקשה"): events this browser recorded. They are: sent, valid answer
  received, failed (with the message) and cancelled, with attempt numbers.
- **"המשך לסקירת טענות"** is enabled only when this run received a valid response **and** its review
  draft exists. Completion of the request alone is not enough.

## Removed provisional code

The provisional agent model was removed, because the API has no agents:
- `types/execution.ts`;
- `stores/executionStore.ts`;
- `services/executionService.ts`;
- `utils/agentExecution.ts`;
- the agent pipeline, cards, details, statistics and progress components.

The request state now lives in `stores/analysisSessionStore.ts` (see `analysis-api-integration.md`).

## If the backend adds progress reporting later

The UI could show stages again if the backend offered either of these:
- an asynchronous job (`202` plus a job id and a status endpoint, or Server-Sent Events);
- per-stage events with real timestamps.

That would need these agreed first:
- the job id;
- the stage vocabulary;
- the event schema;
- how a finished job's result is fetched.
