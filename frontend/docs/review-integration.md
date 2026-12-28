# Review workspace and `/api/evaluate`

The Review page (`/analysis/review`) is where a person corrects the extracted graph before the QBAF
result is used.
- It works on `qbaf.nodes` and `qbaf.edges` of the `/api/analyze` response.
- It sends the corrected graph to `POST /api/evaluate`.
- See `analysis-api-integration.md` for the HTTP layer and the contract discrepancies.

## Data model

- **Original.** The `/api/analyze` response, validated and deep-frozen. It is never edited.
- **Working copy** (`ReviewSession.items`):
  - **Claims** (`ReviewNode`): `id`, `claim_he`, `side`, `evidence.quote_he`, plus review metadata.
  - **Relations** (`ReviewEdge`): `source`, `target`, `type`, plus review metadata.
  - Review metadata is `reviewStatus` (pending, approved or rejected), `origin` (extracted or manual)
    and `originalIndex`. It is frontend-only and never sent.
- **Evidence is nested in each claim**, as in the API. The "ראיות" tab is a view of the claims'
  quotes; editing a quote edits its claim, and there is no separate evidence approval.
- **IDs are stable.**
  - Claim ids never change.
  - A claim added by the reviewer gets the next free `u1`, `u2`…, since the API requires unique ids.
  - Relations are keyed locally by the backend's edge id (`source->target`) or, for manual ones,
    by a local key that is never sent.
- **The change log** records every action, in order. "נערך" (edited) is worked out by comparing the
  item with the original.
- **Storage.** Everything is held in memory only: no `localStorage`, and no server draft (none is
  documented). A warning is shown before leaving the page with changes.

## Review rules

- **Root claim** (`root_id`):
  - It is shown first, with a "טענה מרכזית" badge.
  - It cannot be rejected or removed.
  - If it were missing or rejected, evaluation would be blocked (the backend answers 422 for a
    removed root).
- **Rejecting a claim:**
  - Its relations are listed on the card.
  - They are marked "will be removed with the claim", and their own status is not changed.
  - Progress counts them as decided.
- **Removing:** only items the reviewer added can be removed. A claim that relations still refer to
  cannot be removed.
- **Editing an approved item** sends it back to pending.
- **Editing a quote:**
  - Its old status and position are discarded.
  - It is shown as "נערך · ייבדק בחישוב מחדש" and is not highlighted.
  - The backend re-checks it against `source_text`.
- **Relation editor:** it refuses a self-relation, a duplicate, or a second relation of the other
  type between the same claims in the same direction. It warns about a relation out of the root.

## Validation (`src/utils/reviewValidation.ts`)

Aligned with `qbaf_analysis.clean_graph` and `check_structure`.
- **Errors** block "אישור וחישוב מחדש".
- **Warnings** do not. The backend computes these cases and reports them itself.
- **Pending items** are not validation issues. They are a separate review blocker.

| Rule | Severity | Backend behaviour it mirrors |
|---|---|---|
| Root missing / rejected | error | 422 "אי אפשר למחוק את הטענה המרכזית" / root guessed |
| Duplicate claim id | error | Keeps the first, drops the rest (`duplicate_node`) |
| Claim without text | error | (no backend rule; nothing to show) |
| Relation to a missing claim | error | Dropped (`missing_node`) |
| Relation type not support/attack | error | Dropped (`bad_edge_type`) |
| Self-relation | error | Dropped (`self_loop`) |
| Same pair, same type twice | error | Second silently ignored |
| Same pair, both types | error | Both dropped (`conflicting_edge`) |
| Relation out of the root | warning | Kept, reported as error-severity `edge_from_root` |
| Cycle | warning | Computed approximately; `cycle`, possibly `not_converged` |
| Claim not connected to the root | warning | `disconnected` |
| Court / unknown side | warning | `court_claim` / `unknown_side` |
| Same-side attack, cross-side support | warning | `same_side_attack`, `cross_side_support` |
| Relation of a rejected claim | warning | Removed with the claim (`removed_ids`) |
| Quote missing / not found / edited | warning | `quote_missing`, `quote_not_found` / re-checked |

The backend's own `qbaf.issues` are shown separately as "הערות השרת", for the latest response. They
are information only: the backend computes the graph even when it reports `severity: "error"`.

## "אישור וחישוב מחדש" (`POST /api/evaluate`)

It is enabled when:
- there are no pending items;
- there are no validation errors;
- no evaluation is in flight.

The body is built by `src/utils/evaluateRequest.ts`:

```json
{
  "qbaf": "the received qbaf, every field kept (issues included), with: root_id unchanged; nodes = all claims, each its received fields + edited claim_he / side / evidence.quote_he; edges = relations that are neither rejected nor attached to a rejected claim",
  "source_text": "the exact analysed text",
  "removed_ids": ["rejected claim ids, never the root"]
}
```

- When a quote changed, its `quote_status`, `start` and `end` are removed.
- A relation whose ends changed is sent without its old `id` (the backend assigns `source->target`).
- `weights` is not sent.

Outcomes:
- **Success.** The response is validated and frozen, and stored as `evaluated` together with the
  draft revision it was computed from.
- **Failure.** The message is shown, edits are kept, and the button becomes "ניסיון חוזר".
- **Stale answers.** An answer for an earlier request, or for a replaced review, is discarded.

## Initial versus recalculated scores

- The `/api/analyze` response already contains `base_score`, `final_score` and `summary`, computed on
  the unreviewed extraction. They are not shown on the Review page or in the Agent Center.
- After a successful evaluation, the Review page shows:
  - the root strength, with "זו אינה הסתברות לזכייה בתיק";
  - the leaning (`leaning_he`) and the counts.
- **The evaluated result is current only while the draft is unchanged.** Any later change hides it,
  says that recalculation is needed, and disables "המשך למפת הטיעונים".

## Source document and highlighting

- **The document panel** shows the exact text sent to `/api/analyze`, kept in memory with the run.
  - It does not show a file re-read from disk, so no SHA-256 is needed.
  - It is rendered as text, never HTML.
- **"הצגה במסמך" appears only when all of these hold:**
  - the quote status is `found`;
  - the code-point offsets, converted to UTF-16, select text that is **identical** to `quote_he`;
  - that text lies within the displayed part (the first 100,000 characters).
- **Otherwise:**
  - a found quote whose text at that position differs gets a warning and no highlight;
  - a not-found, missing or unchecked quote gets its status label.
- **No page or paragraph numbers** are shown: the API has none.
- **Quote status labels:** "הציטוט אותר במסמך", "הציטוט לא אותר במסמך", "לא סופק ציטוט",
  "הציטוט לא נבדק", "נערך · ייבדק בחישוב מחדש".
- **On the evidence tab**, each quote says: "איתור הציטוט במסמך מעיד רק שהמילים מופיעות בו, ואינו
  מוכיח שהטענה נכונה."

## For the Graph, Evidence and Summary pages

- `useEvaluatedAnalysis()` (`src/hooks/useEvaluatedAnalysis.ts`) returns the following, or `null`
  until the current draft has been evaluated:
  - `qbaf`, `summary`, `sourceText` and `filename`;
  - `graph` (`getGraphModel`: nodes with `isRoot`, `side`, `baseScore`, `finalScore`, `evidence`
    and `unclearReasons`, plus edges and `rootId`).
- All scores are the backend's; the frontend implements no argumentation semantics.
- `summary.root_strength` is an argumentation strength, never a probability of winning.

## Graph workspace (`/analysis/graph`)

- **Route guard.** `useGraphPage()` uses `getGraphPageState`. It shows the graph only for the
  current run's review draft, evaluated exactly as it is now. Otherwise the page says which step is
  missing:
  - no analysis, analysis running, failed or cancelled;
  - review not evaluated;
  - evaluation running;
  - draft changed since the evaluation (`stale`).
- **Read-only.** The graph does not edit claims or relations; that is done on the Review page. The
  workspace adds view state only: card positions and the selection.
- **Code.**
  - `utils/graphLayout.ts`: Dagre, `rankdir: BT`, so the root claim is at the top.
  - `utils/graphElements.ts`: mapping to React Flow, relation lookups, highlight sets and issues per
    claim or relation.
  - `hooks/useArgumentGraph.ts`: positions and selection.
  - `hooks/useAutoFit.ts`: the automatic view (see **View** below).
  - `components/graph/`: canvas, node, edge, toolbar, legend and panels.
  - React Flow and Dagre are loaded lazily, only on this page.
- **Graph shown as returned.**
  - Every backend node and edge is drawn in the backend's direction: the arrow points at the claim
    affected.
  - Nothing is added, merged, removed or reversed. Cycles, disconnected claims and relations out of
    the root are drawn as they are.
  - Two edges with the same id (not expected) both stay, under distinct view keys.
- **Highlighting.**
  - A selected claim's quote is marked in the document only on an exact match (same rules as the
    Review page: `resolveQuoteHighlight`).
  - Otherwise the document panel and the details explain why it is not marked.

- **View.**
  - The first view is *readable*. The whole graph is shown if it fits at zoom 0.8 or more.
    Otherwise the view is at zoom 0.8, with the root claim and the claims below it in view.
  - "Fit to view" shows the whole graph at any zoom, and keeps doing so when the canvas resizes.
  - Panning, zooming or focusing a claim keeps the user's view; nothing refits it.
- **Layout.**
  - From lg, the page fills the height below the header.
  - Below 1440px of viewport width, the graph route starts with a compact sidebar. An explicit
    sidebar choice (`uiStore.sidebarChosen`) always wins, and other routes are unaffected.
  - The document panel starts open from 1440px and when stacked, otherwise as a rail.
  - Between 44rem and 64rem of content width, an open document is a drawer over the graph.
- **Non-convergence.** When `qbaf.converged` is `false`:
  - the summary bar shows an alert;
  - the root strength and the claim scores are labelled "לא התכנס" in the summary, the cards and
    the details;
  - the leaning is labelled "לא אמינה".
  - Values are shown exactly as returned.
  - A cycle is reported separately, and with a converged calculation it reads "החישוב התכנס".

## Testing status

- The frontend was tested end to end in headless Chrome against the Vite dev server. Every
  `/api/analyze` and `/api/evaluate` call was **intercepted** and answered with fixtures that follow
  the backend contract.
- **No test ran against a live backend.** Integration with the real FastAPI server still has to be
  verified.
- The test scripts and fixtures are kept outside the repository and are not in the production bundle.
- Last results (Stage 10):
  - graph workspace: 36/36;
  - backend-integration flow: 28/28;
  - upload / New Analysis: 54/54;
  - `tsc -b`, `eslint` and `vite build` pass.

## Known limitations (graph workspace)

- **Minimap.** On short canvases it can initially cover part of a card at the bottom. Panning or
  "Fit to view" moves the graph clear of it.
- **Short screens.** At about 1093×615 with the non-convergence warning shown, the graph card is
  about 400px tall.
- **Narrow content.** Between 44rem and 64rem of content width, an open document is a drawer over
  part of the graph until it is closed.
- **Readable first view.** Large graphs open at zoom 0.8 with the root in view, not the whole graph.
  "Fit to view" shows everything.
- **Not yet implemented.** The Evidence and Summary steps are shown as "בפיתוח" and have no pages
  behind them.
- **Quote highlighting.** The document highlights a quote only when it matches exactly at the
  backend's offsets. Quotes the backend matched after normalisation are listed but not highlighted
  (see question 1 below).

## Questions for the backend team

1. **Exact quote matches.** Return the exact matched substring (or offsets of the unnormalised
   match), so normalised matches can be highlighted safely.
2. **Extractor output.** Update the extractor prompt to produce `root_id`, `side`
   (plaintiff/defendant) and `strength_level`, as `CONTRACT.md` requires. Also map "המערער" and
   "המדינה" in `_side`, or decide that those speakers are out of scope.
3. **Duplicate edges.** Report a dropped duplicate edge as an issue, as other drops are.
4. **Error format.** Return a JSON `{detail}` for every error, including unexpected exceptions in
   `/api/evaluate`. Document 400 and the FastAPI validation 422.
5. **`outcome` field.** Should `outcome` (the court's decision) be removed from `qbaf`?
6. **Persistence.** Is server-side persistence of reviews planned? Nothing is saved now.
7. **Weights.** Are weight modes (`levels`, `given`) meant to be user-facing? If so, the frontend
   needs the agreed `STRENGTH_LEVELS`.
