# Review integration: what the Review workspace needs from the backend

Status: **draft for team discussion.** Nothing in this document is an agreed API contract.
Related: [analysis-api-integration.md](./analysis-api-integration.md) (starting an analysis),
[agent-execution-integration.md](./agent-execution-integration.md) (execution updates).

The Review workspace (`/analysis/review`) is where a person checks what the extraction agents
produced before the QBAF graph is built. They can correct, add, approve and reject claims, evidence
and support/attack relations, and compare them with the source document. The frontend is
complete against a provisional model and shows no review data until a real backend supplies it.

## Confirmed (current frontend behaviour)

- **No results are loaded.** `src/services/resultsService.ts` defines the boundary
  (`fetchExtractionResults`, `saveReviewDraft`, `submitReview`) but makes no network calls;
  `RESULTS_BACKEND_AVAILABLE` and `REVIEW_PERSISTENCE_AVAILABLE` are `false`. In production the page
  shows only honest states: no analysis, not started, running, failed, or completed but results not
  received.
- **Results availability.** A completed execution does not guarantee reviewable results. Results count
  as available only once an extraction for that analysis has been received
  (`useReviewStore.receiveExtraction`). The Agent Center's "continue to review" and the Review page
  use the same rule.
- **Scoping.** A review belongs to the backend-issued analysis ID of the tracked analysis. Results
  for any other analysis are discarded; switching analysis hides the previous review.
- **The original extraction is immutable.** It is kept deep-frozen. Edits go to a working copy and
  every user action is recorded as a change (entity, action, values before and after, time).
  Extracted items are never deleted: they can only be rejected. Only manually added items can be
  removed, with confirmation, and never while other items refer to them.
- **Drafts are local.** The draft lives in memory for the open tab: it survives navigation between
  pages but not a reload. Nothing is written to localStorage. The page says so and never claims a
  server save; the browser asks for confirmation before leaving while there are changes.
- **"Continue to graph" is disabled.** It needs no pending items, no validation errors, at least
  one approved claim, **and** the server's confirmation that graph construction can proceed. The
  last condition cannot be met until review submission exists, so the action stays disabled.
- **Source document.** The local file is shown only when its SHA-256 matches a hash supplied for the
  submitted document; a matching file name is not treated as proof. Otherwise the panel explains why,
  and the quotes in each item are the reference. Quotes are highlighted only in text documents and
  only when the location is unambiguous (see "Source references"). PDF passages are never
  highlighted: the browser's built-in viewer cannot do it.
- **Safety.** All text is rendered as plain text. Nothing is generated on the client: no claims,
  quotes, scores, confidence values, strengths or conclusions. Argumentation semantics (DF-QuAD or
  other) are not implemented in the frontend.

## Provisional frontend model (not a backend contract)

Defined in `src/types/argumentation.ts` (shared with the future Graph and Evidence pages) and
`src/types/review.ts`. A future adapter maps the real payload onto it.

| Concept | Frontend model | Notes |
|---|---|---|
| Extraction result | `ExtractionResult` | `analysisId`, optional `revision`, `document`, `claims`, `evidence`, `relations` |
| Source document identity | `SourceDocumentIdentity` | `id`, `name` (display only), optional `sha256` |
| Source reference | `SourceReference` | all optional: `quote`, `page`, `paragraph`, `charStart`, `charEnd` |
| Claim | `Claim` | `id`, `text`, `party`, optional `source`, optional `baseScore` |
| Evidence | `Evidence` | `id`, `description`, `party`, `claimIds`, optional `source` |
| Relation | `Relation` | `id`, `sourceClaimId`, `targetClaimId`, `type` (`support` \| `attack`); the source supports or attacks the target |
| Party | `Party` | `plaintiff`, `defendant`, `third-party`, `shared`, `unknown`; uncertain attribution stays `unknown` |
| Review metadata | `ReviewMeta` | `origin` (`extracted` \| `manual`), `reviewStatus` (`pending` \| `approved` \| `rejected`) |
| Change record | `ReviewChange` | `seq`, `entityType`, `entityId`, `action` (`create`, `update`, `approve`, `reject`, `reopen`, `remove`), `before`, `after`, `at` |
| Submission content | `ReviewSubmission` | `analysisId`, `baseRevision`, `items`, `changes` (client-side content, not a request schema) |

Review rules built on this model:

- Every extracted item starts **pending**. Manually added items also start pending.
- **Modified** is not a stored flag: an extracted item is modified when its editable fields differ
  from the original. Editing an **approved** item returns it to pending (logged as `reopen`).
- Editable fields: claim `text` and `party`; evidence `description`, `party` and `claimIds`;
  relation endpoints and `type`. Source references are never editable. Manual evidence has no quote
  or source reference.
- **Approving evidence is not verifying it.** Approval means the extraction is acceptable; checking
  the quote and the facts is the separate Evidence verification stage.
- A rejected claim shows the evidence and relations that refer to it. They are never changed or
  deleted automatically.

### Validation (`src/utils/reviewValidation.ts`)

Rejected items are excluded from the graph, so most rules look only at the others.

| Rule | Severity |
|---|---|
| Claim text / evidence description required | error |
| Party must be one of the five values (`unknown` is valid) | error |
| IDs unique per entity type | error |
| Evidence refers to a claim that does not exist | error |
| Evidence associated with a rejected claim | warning |
| Evidence with no associated claim | warning |
| Relation type other than support/attack | error |
| Relation endpoint missing from this analysis | error |
| Relation (not rejected) with a rejected endpoint | error |
| Duplicate relation: same source, target and type | error (the editor also refuses to create one) |
| Same source and target with a different type | warning |
| Self-relation | warning, pending the graph contract |
| Relation on a directed cycle | warning, pending the graph contract |
| Items still pending | error (one summary per type) |

## Information required from the backend team

1. **Extraction result schema.** The payload for one analysis: claims, evidence, relations and the
   document identity, with field names, types and which fields are optional. Is it delivered as one
   result, or incrementally per agent?
2. **Stable IDs.** IDs for claims, evidence and relations that are unique within an analysis and
   stable across re-extractions and revisions, so review decisions can be matched to items. Are IDs
   ever reused?
3. **Party attribution.** The vocabulary (the frontend proposes plaintiff, defendant, third party,
   shared, unknown) and how the extractor expresses uncertainty. Can evidence belong to no party?
4. **Source document identity.** An identifier of the submitted document and a SHA-256 of its exact
   bytes, so the frontend can show the local file only when it is provably the same. Alternatively,
   an endpoint that serves the stored document.
5. **Source references.** For each claim and evidence item: the exact quote (verbatim, never
   paraphrased), page and/or paragraph, and character offsets. What text do offsets index into (the
   original file, or text extracted from a PDF), in which unit (UTF-16 code units, code points,
   bytes), and is the end exclusive? How are paragraphs numbered?
6. **Base score ownership.** Does the extraction supply a base score per claim (range, meaning), or
   does the backend assign it later? Can the reviewer change it? Base scores are shown only when
   supplied and are kept apart from computed QBAF strengths, which the frontend never calculates.
7. **Evidence association rules.** Can evidence support several claims? Can it exist without a
   claim? Can it be associated with a relation rather than a claim?
8. **Graph structure constraints.** Are self-relations allowed? Cycles? Several relations between
   the same pair (for example support and attack)? Must the approved graph be connected? Until this
   is agreed the frontend flags self-relations, cycles and conflicting pairs as warnings, without
   assuming they are invalid.
9. **Review status and approval rules.** Must every item be reviewed before the graph is built, or
   may pending items be excluded? Is at least one approved claim required? Can a reviewer approve
   evidence attached only to rejected claims?
10. **Draft persistence.** Can review drafts be saved on the server and resumed after a reload or on
    another device? Can several people review the same analysis, and if so how are edits locked or
    merged? How long are drafts kept, given that they contain legal content?
11. **Review submission.** What is submitted: the full reviewed items, the change log, or both? The
    frontend can provide both (`ReviewSubmission`). What does the response contain?
12. **Result versioning and conflicts.** Do extraction results carry a revision? Can they change
    after review has started (re-extraction)? How are conflicts reported when a submission is based
    on an older revision? The frontend keeps a newer result aside while the draft has changes, and
    replaces the draft only when the user confirms.
13. **Graph readiness confirmation.** How the server confirms that graph construction can proceed
    for exactly the submitted review (for example a status in the submission response, with the
    revision it applies to). Any later edit clears a previous confirmation.
14. **Errors.** The structure of load, save and submit errors, which parts are safe to show, and
    stable codes for Hebrew messages.

## Proposals (not agreed)

- Document identity: `{ id, name, sha256 }` with `sha256` as lowercase hex of the submitted bytes.
- Source reference offsets: UTF-16 code units into the exact text the frontend can display (the
  plain-text file, or text extracted from the PDF by the backend and served with the result),
  `charEnd` exclusive. The frontend already accepts an offset only when it selects exactly the quote.
- Versioning: a monotonically increasing integer `revision` on every extraction result; submissions
  carry `baseRevision`, and the server answers a stale base with a conflict.
- Submission response: `{ accepted, revision, graphReady }`, where `graphReady` refers to that
  revision.

## Frontend changes once the contract is agreed

- Implement `fetchExtractionResults()` with an adapter onto `ExtractionResult` (keeping only
  user-safe text), set `RESULTS_BACKEND_AVAILABLE` to `true`. `useReview` already calls it when the
  tracked analysis completes and hands the result to `receiveExtraction()`.
- Implement `saveReviewDraft()` and `submitReview()`, set `REVIEW_PERSISTENCE_AVAILABLE` to `true`,
  enable the "שמירה בשרת" action, and call `useReviewStore.getState().confirmGraphReadiness()` when
  the server confirms readiness.
- Adjust the self-relation, cycle and pending-item rules in `src/utils/reviewValidation.ts` to the
  agreed graph contract.
- If the backend serves the stored document or its extracted text, show it in the source panel
  instead of relying on the local file.
