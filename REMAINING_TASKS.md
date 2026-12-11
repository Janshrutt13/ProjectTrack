# ProjectTrack — completion record and external follow-up

Updated: 11 December 2026, Asia/Calcutta.

The code and local verification work from the previous handoff has been implemented. **Two live verification groups remain: initial Gemini enrichment and the explanation/evaluation/interview workflow.** On 11 December the configured model returned HTTP 503/high demand for enrichment and explanation requests. The previous quota error is historical; today's blocker is provider availability. Do not treat mocked provider tests as successful live AI calls.

## 11 December audit and fixes

- [x] Audited the previous checklist against current code and reran the 41 backend tests.
- [x] Confirmed Vite is pinned to port 5173 with `strictPort`; no silent switch to a rejected origin.
- [x] Removed the misleading backend-offline hint from API rejection messages; only network failures show that hint.
- [x] Fixed continued saving after browser restore. Restored work previously recovered history but stopped autosaving subsequent changes. Browser verification now covers a second studied lesson being persisted after restore.
- [x] Clear stale entry errors when successfully restoring saved work.
- [x] Added a bounded live follow-up verifier for explanation, written evaluation and interview output. It validates source IDs/verdicts, stops on provider failure and exits nonzero when incomplete.
- [x] Tightened the enrichment diagnostic: failures exit nonzero, and success requires an enriched lesson plus an AI assessment. It records a sanitized result without exposing credentials.
- [x] Preserved `backend/.env` and existing credentials. No deployment or new infrastructure was added.

The fresh enrichment attempt returned `provider_busy` (503). A separate real source-refetched explanation request also returned 503, so evaluation and interview calls were deliberately not repeated against the unavailable provider. `artifacts/live-followups-results.json` records the failed explanation; no live success is claimed.

## Implemented and checked

- [x] Corrected the concrete generated-ID mismatch: new flow, assessment and interview IDs are assigned deterministically by the server. Model-generated IDs no longer cause otherwise valid content to fail the `ai-` naming convention. Existing component, lesson and evidence references still undergo strict validation.
- [x] Added a regression case with an ordinary model-generated flow ID; retained atomic rejection of fabricated source evidence. The exact cause of every earlier live rejection cannot be reconstructed without a successful provider response.
- [x] Kept the compact provider schema and full local Pydantic validation. Re-enrichment replaces identical generated entities rather than duplicating IDs.
- [x] Ensured cancellation cancels both enrichment requests. Tested upstream cancellation and concurrency-slot release during retrieval and after partial results.
- [x] Distinguished quota exhaustion (HTTP 429) from temporary provider overload (503), with actionable messages and preserved static analysis.
- [x] Added cancellation inside the partial workspace, retained-error messages, and ignored events arriving after cancellation.
- [x] Browser-tested IndexedDB save → reload → restore → clear.
- [x] Browser-tested unavailable-repository, archive-limit, GitHub-rate-limit, malformed-import and unsupported-language screens with controlled responses.
- [x] Browser-tested partial-to-final replacement without losing progress or the current learning section.
- [x] Browser-tested large graph capping/group expansion and exact evidence navigation to line 1,050 in a 1,200-line source file.
- [x] Paginated source display to 200 lines; source references and symbols open the correct page.
- [x] Added explicit graph-layout loading and a fallback layout. Corrected a focus-handler interaction that swallowed pointer activation; graph cards now use native buttons. Pointer and keyboard selection checks pass.
- [x] Replaced the generic lesson diagram with the lesson's actual source dependencies, labeled as a static dependency view.
- [x] Added source-specific code-comprehension, failure-scenario and dependency-trace assessments alongside component identification and reasoning. Symbol questions cite exact symbol ranges.
- [x] Added per-session interview response summaries and links to revise the topics practiced. Self-review is not represented as demonstrated mastery.
- [x] Browser-tested mocked adaptive follow-ups retaining evidence, written verdicts updating the correct assessment, and cached AI feedback/history surviving JSON export/import.
- [x] Preserved the landing page and How it Works shortcut. No credentials or environment values were changed.
- [x] Restarted the updated API and completed a real public GitHub analysis without spending Gemini quota.
- [x] Updated README run/test instructions and limitations.

## Verification

| Check | Result |
| --- | --- |
| Backend suite | 41 passed |
| Frontend suite | 27 passed |
| ESLint | Final check passed |
| Local origin regression | Both configured port-5173 origins accepted; port 5174 rejected; misleading offline hint absent |
| Production build | Final graph-adjusted production build passed |
| Remaining-workspace browser suite | Passed persistence, errors, cancellation, progressive updates, large graphs/source and mocked AI state/caching |
| Graph activation regression | Pointer and keyboard selection passed |
| Full workspace/mobile suite | Final rerun passed |
| Live GitHub pipeline | Passed: 6 JS/TS source files, 21 architecture nodes, 5 dependency walkthroughs, 6 lessons |
| Live Gemini | 11 December: initial enrichment and source-refetched explanation returned provider_busy / HTTP 503 |

Reports/screenshots are under `artifacts/`, including `remaining-workspace-results.json`, `workspace-results.json`, `live-analysis.json` and `graph-selection-verified.png`. Artifacts may contain source and answers and are Git-ignored.

## Only external verification still outstanding

- [ ] Once the configured Gemini model is available, run one deliberate live enrichment check. Verify the enriched overview, source references and at least one generated lesson/question through both backend validation and frontend import.
- [ ] Verify successful live source-refetched explanation, written evaluation and adaptive interview feedback. The interaction paths pass mocked browser tests, but successful live provider output still needs confirmation.
- [ ] If a real response is rejected, use `backend/check_enrichment.py` to inspect the sanitized validation category and add a targeted regression. Do not weaken evidence validation or retry repeatedly against exhausted quota.

On 6 December the provider reported a daily free-tier request limit of 20. On 11 December it instead reported high demand (503). No missing credentials were identified. The existing `backend/.env` is server-only and must not be overwritten or printed. Availability of the configured model, or a user-selected available model, is the next dependency; no new infrastructure or public deployment is needed for local use.

## Scope and limitations reviewed against the Phase 2 brief

The eight-section workspace, stateless analysis, evidence classification, diagrams, code exploration, education, assessments, interviews, hypothetical reasoning, local persistence and exports are implemented. Supported static analysis remains JavaScript/TypeScript syntax, imports, symbols and route candidates. Dynamic dispatch, aliases and cross-file call resolution may remain unresolved. Dependency walkthroughs are not runtime traces; generated flows and intent remain inferred. These limits are intentional and visible in the UI and README.

The graph shows up to 80 entities at a time, with filters and grouping. Its on-demand ELK/React Flow chunk remains substantial and triggers a build-size warning; this is a performance optimization opportunity, not a failed build. No authentication, database, arbitrary repository-code execution, persistent server-side source storage or public deployment was added.

## Resume commands

Run from `C:\Users\lenovo\OneDrive\Desktop\ProjectTrack`. Check for existing servers first.

```powershell
# Terminal 1
backend/.venv/Scripts/python.exe -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000
# Terminal 2
npm.cmd run dev
```

Open `http://127.0.0.1:5173`; offline example: `/analyze?example=1`.

```powershell
npm.cmd run lint
npm.cmd test
npm.cmd run build
backend/.venv/Scripts/python.exe -m pytest backend/tests -q
node scripts/workspace-check.mjs
node scripts/remaining-workspace-check.mjs
node scripts/check-graph-selection.mjs
node scripts/check-local-origins.mjs
# Real GitHub, no Gemini calls:
node scripts/test-live-api.mjs
```

Only after quota is available:

```powershell
node scripts/test-live-api.mjs --ai
backend/.venv/Scripts/python.exe backend/check_enrichment.py
node scripts/live-workspace-check.mjs
node scripts/check-live-followups.mjs
```

Do not restart completed development from scratch. Continue only the external live verification or a newly requested change.
