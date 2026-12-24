# Analysis API integration: open questions and proposals

Status: **draft for team discussion.** Nothing in this document is an agreed API contract.

The New Analysis page (`/analysis/new`) lets a user select and validate a document, but it does not
start an analysis yet. Starting one depends on a backend contract that has not been agreed. This
document lists what the frontend needs from that contract.

## Current state (confirmed)

These describe the frontend as it is implemented today.

- Integration boundary: [`src/services/analysisService.ts`](../src/services/analysisService.ts).
  - `ANALYSIS_BACKEND_AVAILABLE` is `false`, so the "התחלת ניתוח" button is always disabled and the
    page explains why.
  - `startAnalysis(submission)` makes no network call; it throws `AnalysisBackendUnavailableError`.
- What the frontend has to submit (`AnalysisSubmission` in `src/types/analysis.ts`): the original
  `File` and its detected format (`pdf`, `txt` or `json`). This is the client's input, not a request
  schema.
- Supported formats: PDF (`.pdf`), plain text (`.txt`, UTF-8) and JSON (`.json`).
- Client-side checks (they catch mistakes early; they do not guarantee integrity or safety):
  - extension, and the browser-reported MIME type when it is specific;
  - empty files;
  - PDF: the `%PDF-` header within the first 1024 bytes;
  - TXT: valid UTF-8, not empty, no NUL bytes;
  - JSON: valid UTF-8 and parsable syntax. No schema is assumed.
- A **provisional** client-side size limit of 25 MB (`PROVISIONAL_MAX_FILE_SIZE_BYTES` in
  `src/constants/documentConfig.ts`). It exists only to keep in-browser reading responsive and is
  not a server limit.
- Documents are kept in memory only. They are not written to `localStorage` and are gone after a
  page reload.
- Selecting from a case dataset is shown as unavailable; there is no dataset API yet.

## Questions to agree on

1. **Endpoint and transport.** Which URL and method starts an analysis? Should the frontend send a
   file (for example `multipart/form-data`), or text the client has already extracted? Is there a
   separate upload step that returns a document ID?
2. **Request fields.** Which fields are required besides the file (format, original file name,
   language, options)? Who decides the format: the server, from the content, or the client?
3. **Limits.** What is the server's maximum file size, and are there page or character limits?
   The client's provisional 25 MB limit should be replaced with that value.
4. **Server-side validation.** Which checks does the server run, and what error format does it
   return, so the UI can show Hebrew messages for each case?
5. **JSON input.** Is there an agreed schema for JSON judgments? Until there is, the client only
   checks syntax.
6. **Text encoding.** Is UTF-8 the only accepted encoding for `.txt`? Hebrew files saved as
   Windows-1255 are currently rejected on the client.
7. **Response and progress.** Is an analysis synchronous or a long-running job? If it is a job:
   what identifies it, how is progress reported (polling, Server-Sent Events, WebSocket), and how is
   it cancelled? The Agent Center's detailed needs (agent definitions, statuses, events, progress
   semantics) are listed in [agent-execution-integration.md](./agent-execution-integration.md).
8. **Results.** Which response describes the extracted claims, evidence, relations and QBAF
   strengths that the Agents, Review, Graph, Evidence and Summary pages will display?
9. **Errors and retries.** Which HTTP statuses and error codes exist, which are worth retrying, and
   what are the timeouts?
10. **Authentication, privacy and retention.** Is authentication required? How long does the server
    keep uploaded judgments and results, and can a user delete them?
11. **Dataset.** Which API lists and fetches judgments from the case dataset, and with which
    metadata?
12. **Environment configuration.** How does the frontend learn the API base URL in each environment
    (for example a Vite environment variable)?

## Proposals (not agreed)

These are suggestions to start the discussion only.

- Upload the original file as `multipart/form-data` instead of sending text extracted in the
  browser, so the server works from the authoritative bytes and remains the final validator.
- Treat an analysis as an asynchronous job: the start call returns a job identifier, and the Agents
  page follows its progress. Only then should the UI navigate to that page.
- Return errors in one consistent shape with a stable machine-readable code, so the frontend can map
  each code to a Hebrew message in one place.
- Read the API base URL from a Vite environment variable rather than hard-coding it.

## What changes in the frontend once the contract is agreed

- Implement `startAnalysis()` in `src/services/analysisService.ts` and set
  `ANALYSIS_BACKEND_AVAILABLE` to `true`.
- Replace `PROVISIONAL_MAX_FILE_SIZE_BYTES` with the server limit.
- Add response and job types under `src/types/`, and map server error codes to messages in
  `src/constants/`.
- Components such as `AnalysisActions` already go through the service and the readiness check, so
  they should need few or no changes.
