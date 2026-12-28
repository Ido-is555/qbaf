# Analysis API integration

How the frontend talks to the analysis backend. Source of truth: `poc/backend/CONTRACT.md`, the
examples in `poc/backend/examples/` and the implementation (`main.py`, `qbaf_analysis.py`,
`llm_extractor.py`) on `feature/qbaf-engine`. Where the contract and the code differ, the frontend
follows the code and the difference is listed under [Discrepancies](#discrepancies-and-open-questions).

## Configuration

- `VITE_API_BASE_URL` (see [`.env.example`](../.env.example)); for example `http://localhost:8000`.
  - Put local values in `.env.local`, which git ignores.
  - The value is compiled into the browser bundle, so it must never be a secret.
- During `npm run dev` the base URL defaults to `http://localhost:8000`.
- A production build has no default. Without the variable, starting an analysis is disabled and the
  page says why.

## Endpoints used

| Endpoint | When | Request | Response |
|---|---|---|---|
| `POST /api/analyze` | "התחלת ניתוח" | `{filename, text}` | `{qbaf, summary}` |
| `POST /api/evaluate` | "אישור וחישוב מחדש" on the Review page | `{qbaf, source_text, removed_ids}` | `{qbaf, summary}` |

- `/api/upload` and `/api/health` are not used.
- `weights` is never sent to `/api/evaluate`, so the backend default (`uniform`) applies.

## Code map

| Concern | File |
|---|---|
| Base URL and the backend limits checked early | `src/constants/apiConfig.ts` |
| HTTP, and turning errors into Hebrew messages | `src/services/apiClient.ts` |
| The two endpoints; validated responses | `src/services/qbafApi.ts` |
| Contract types (snake_case, as on the wire) | `src/types/qbaf.ts` |
| Response validation at the boundary | `src/utils/qbafParse.ts` |
| Analysis run: request state, abort, retry, stale guard | `src/stores/analysisSessionStore.ts` |
| Review draft and evaluation | `src/stores/reviewStore.ts`, `src/utils/evaluateRequest.ts` |
| Read models for the Graph, Evidence and Summary pages | `src/utils/evaluatedSelectors.ts`, `src/hooks/useEvaluatedAnalysis.ts` |

## Starting an analysis (New Analysis page)

Only **TXT** is sent to the live analysis.
- PDF and JSON files can still be selected and previewed.
- The page explains that they are not sent, and they are never converted to text.
- Dataset selection stays disabled until a dataset format and access method are agreed.

"התחלת ניתוח" is enabled only when all of these hold:
- a valid UTF-8 `.txt` file is selected;
- its text has at least 30 non-blank characters (`main.analyze_text` returns 400 below that);
- an API base URL is configured;
- no analysis request is already in flight.

What is sent and kept:
- `text` is the decoded file content, exactly as previewed.
  - A leading BOM is removed by the decoder; nothing else is changed.
- The same string is kept with the run (`AnalysisSession.sourceText`).
  - The Review page displays it.
  - Quote offsets are resolved against it.
  - It is sent back as `source_text` to `/api/evaluate`.
- If the text is longer than 35,000 characters, a warning says that the extractor reads only the
  beginning (`llm_extractor.py` truncates the text).

## Request lifecycle

The analysis run lives in `analysisSessionStore`.
- **Local identifier.** Each run gets a local id (`crypto.randomUUID`). It is shown as "מזהה הפעלה
  (מקומי)" and is never presented as a server id: the backend issues none.
- **One request at a time.** `startAnalysis` refuses while a request is in flight, so a double click
  sends once. The button is also disabled.
- **Cancel.** "ביטול הבקשה" aborts the `fetch`.
- **Retry.** Resends the same text, with a new attempt number.
- **Stale responses are discarded.** A response is applied only if its run and attempt are still
  the ones awaited.
- **Replacing a run.** Starting a new analysis aborts the old request and clears the old review. If
  the review has changes, the user confirms first.

Responses are validated before use (`qbafParse.ts`).

These reject the response:
- missing `qbaf` or `summary`;
- empty `nodes`;
- duplicate node ids;
- an edge that points to an unknown node or has an invalid type;
- a `root_id` that is not a node, or an `is_root` flag that disagrees with it;
- scores that are not numbers between 0 and 1.

These are mapped to a safe value instead:
- an unrecognised `side` becomes `unknown`;
- an unrecognised `quote_status` becomes `not_checked`, and its offsets are dropped.

Extra fields are kept and sent back.

## Errors

Every failure is shown in Hebrew. The draft and the source text are kept, and retry is offered.

| Case | Message shown |
|---|---|
| 400, 422 or 500 with `detail` as a string | The backend's `detail`, as written |
| 422 from FastAPI request validation (`detail` is a list) | "השרת דחה את מבנה הבקשה (422)." The list is under "פרטים טכניים" |
| 500 without a JSON body (an unhandled exception) | "אירעה שגיאה בשרת הניתוח (500)." |
| No response (server down, wrong URL, CORS) | "לא ניתן להתחבר לשרת הניתוח…" |
| Response not in the documented shape | "התשובה מהשרת אינה במבנה המתועד…" The problems are under "פרטים טכניים" |
| Cancelled | Not an error: the run shows "בוטל", with "שליחה מחדש" |

## Discrepancies and open questions

These were found by comparing `CONTRACT.md`, the examples and the code.

1. **The extractor prompt does not ask for `root_id`, `side` or `strength_level`.**
   - `CONTRACT.md` says these three fields are required from the extraction.
   - The prompt in `llm_extractor.py` asks for none of them.
   - With a live model, the backend therefore guesses the root (an issue `root_guessed`).
   - It also derives `side` from `speaker_he`.
2. **The prompt uses criminal-appeal speakers.**
   - The prompt says "המערער", "המדינה", "בית המשפט המחוזי/העליון".
   - `_side` does not recognise "המערער" or "המדינה", so those claims become `unknown`.
   - Court claims become `court`, although `CONTRACT.md` says court claims should not appear.
   - The sample ruling is a civil case.
3. **Evidence offsets are Unicode code points (Python indices).** JavaScript uses UTF-16, so they
   are converted (`codePointRangeToUtf16`). This makes a difference after emoji or other astral
   characters.
4. **`text.slice(start, end)` is not always the quote.**
   - `locate_quotes` matches after removing vowel marks and direction marks, collapsing
     whitespace and unifying quotation marks and dashes (the backend's own test expects a
     double-spaced slice).
   - The frontend highlights only an exact match.
   - Otherwise it shows "the server found the quote, but the text at its position is not
     identical", without a highlight.
   - Question: should the backend also return the matched source substring, or normalise less?
5. **Error codes beyond the contract.**
   - `/api/analyze` returns **400** for text under 30 characters, and `/api/upload` returns 400s.
     The contract lists only 422 and 500.
   - FastAPI's own request validation also returns **422**, with a list `detail`.
   - An exception other than `GraphError` in `/api/evaluate` returns a plain-text **500** with no
     `detail`.
6. **Not everything is reported.**
   - The module docstring says "Nothing is dropped silently".
   - But a second edge with the same source, target and type is dropped without an issue.
   - The frontend blocks duplicates, so it never sends one.
7. **`issues` appears twice.** It is in both `qbaf.issues` and `summary.issues`, with the same list.
   The frontend reads `qbaf.issues`.
8. **Extractor fields pass through unfiltered.**
   - `qbaf` passes through every extractor field (`{**raw, ...}`).
   - For example, the prompt's `outcome.result_he` (the court's decision) would reach the client.
   - The frontend never displays unknown fields.
   - Question: should the backend drop `outcome` so the result does not leak into the argument
     review?
9. **No real document identifier.**
   - `document_id` defaults to the file name, and `case_numbers` defaults to `[filename]`.
   - There is no server-side analysis id, so the frontend keys everything by its local run id.
10. **`severity: "error"` does not block.**
    - `edge_from_root`, `court_claim` and `not_converged` are reported as errors, but a result is
      still returned.
    - The frontend shows these "server notes" as information. Only its own blocking rules
      (see `review-integration.md`) prevent evaluation.
11. **`source_text` is optional in `EvaluateRequest`.** Without it, quote checks are kept from the
    earlier response. The frontend always sends it.
12. **Weight levels are provisional.** Weight levels (`STRENGTH_LEVELS`) are marked as provisional
    in the backend. The frontend does not offer weight modes.
