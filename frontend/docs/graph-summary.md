# Graph and Summary pages

`/analysis/graph` and `/analysis/summary` show the `/api/evaluate` response of the current review
draft. Both read it from `useEvaluatedAnalysis()` and compute no scores of their own.

- When no evaluation matches the draft (no analysis, not evaluated yet, or changed since), both pages
  show `GraphEmptyState` with the way back. An outdated result is never displayed.
- `/analysis/graph?claim=<id>` opens the map with that claim selected. The Summary page links this way.
- Layout is done with dagre (`utils/graphLayout.ts`), with the root claim on the right. Claims without
  any relation are listed under the map, because they do not affect the result.
- Edges point from the supporting or attacking claim to the affected claim.
- Clear and undecided leaning ranges are drawn from `LEANING_THRESHOLDS`, which mirrors the engine's
  constants. The leaning itself always comes from the response.
- The weights comparison comes from `summary.weights.comparison`. The level values
  (0.3 / 0.5 / 0.7) are provisional.

## Not covered

- Switching weights from the UI: the request omits `weights`, so the backend default applies.
- Extraction with the new agents (`POST /extract`, branch `backend_agents_ido`) is a separate server.
  The frontend calls `/api/analyze`, which still uses the extractor in `poc/backend`.
