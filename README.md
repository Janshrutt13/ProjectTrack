# ProjectTrack

A source-linked architecture and learning workspace for public GitHub JavaScript/TypeScript repositories. Includes real snapshot analysis, interactive graphs, flows, highlighted code, lessons, assessments, interview practice and curated resources.

No account, database or repository-code execution is required. The API processes bounded archives in memory. Progress stays in browser memory unless you opt into browser storage or export JSON.

## Run locally on Windows

Open two terminals in this project folder. The installed environment is ready to use.

**Terminal 1 — API**

```powershell
backend/.venv/Scripts/python.exe -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000
```

**Terminal 2 — frontend**

```powershell
npm.cmd run dev
```

Open **http://127.0.0.1:5173**. Keep both terminals open; Ctrl+C stops a server. If a port is occupied, use the running server or stop it before restarting. Vite uses strict port 5173 so duplicate launches cannot silently move to an origin the API rejects. Vite proxies `/api` to port 8000.

For a fresh installation (Python 3.11–3.13 and Node 22+):

```powershell
npm.cmd install
py -m venv backend/.venv
backend/.venv/Scripts/python.exe -m pip install -r backend/requirements.txt
```

Create `backend/.env` from `backend/.env.example` only if it does not already exist. Restart the API after changing its settings.

## Environment

Credentials belong only in `backend/.env`. Never put them in `VITE_*` variables or commit them.

| Setting | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Initial AI enrichment and requested explanations/evaluations. Static analysis works without it. |
| `GEMINI_MODEL` | A structured-output model available to your key. |
| `GITHUB_TOKEN` | Optional; increases GitHub API allowance. Public repositories only. |
| `CORS_ORIGINS` | Allowed frontend origins; localhost and 127.0.0.1 on port 5173 by default. |
| `AI_MAX_OUTPUT_TOKENS` | Per-request output allowance; default 4096. |
| `AI_MAX_REQUESTS_PER_HOUR` | Per-process provider budget; default 30. Initial enrichment uses two bounded requests. |
| `MAX_*`, `RATE_LIMIT_PER_MINUTE` | Source, archive, concurrency and anonymous request limits. |

Selected redacted source goes to Gemini for initial enrichment when configured and follow-up requests you initiate. Redaction is heuristic. JSON downloads include retained source and written answers; review before sharing.

## Test the workflow

1. Click **Try a demo** in the navbar, or open **http://127.0.0.1:5173/analyze/demo**. The pre-analyzed Field Notes workspace requires only the frontend, with no backend, GitHub scan or AI calls. The older `?example=1` URL still works.
2. Explore architecture: select nodes/edges, change system/component/dependency views, search, filter, change layout and export SVG. Inspector actions lead to source, lessons and assessments.
3. Play and scrub a flow. Follow evidence links to highlighted source lines.
4. Study a lesson and answer an assessment. Studied lessons and demonstrated objective checks are tracked separately.
5. Start a mock interview, submit an answer for self-review and export the report. Live repositories also support grounded feedback and adaptive follow-ups.
6. Use **Export → Download complete JSON**. Open `/analyze` and import it; check that progress and assessment/interview history remain.
7. Optionally enable browser storage in the export panel. Demo progress uses its own slot and restores on `/analyze/demo`; real analyses restore through `/analyze`. Subsequent progress continues saving automatically. Clearing a demo leaves your real analysis untouched.
8. Return home and analyze a small public repository, such as `sindresorhus/p-limit`. Watch actual stages, open partial analysis while AI runs and request an explanation from a source file.

## Automated checks

The demo bundle uses schema version 1.0 and the real source in `backend/tests/fixtures/field-notes`. Regenerate it with `backend/.venv/Scripts/python.exe backend/generate_fixture.py`; authored source notes live in `backend/demo_content.py`. The local identity `local:field-notes` is accepted only for labeled examples. Written demo answers use reference answers and rubrics, never live grading. Authentication, deployment and external search are not implemented by this controlled example.

```powershell
npm.cmd run lint
npm.cmd test
npm.cmd run build
backend/.venv/Scripts/python.exe -m pytest backend/tests -q
```

With the frontend running and Chrome installed:

Run `node scripts/demo-check.mjs` to verify offline requests, real/demo state isolation, reference feedback, exports, refresh and responsive themes.

```powershell
node scripts/workspace-check.mjs
node scripts/remaining-workspace-check.mjs
node scripts/check-local-origins.mjs
node scripts/browser-check.mjs
node scripts/check-branched-menu.mjs
```

Browser checks cover navigation, graph inspection, flows, code, learning, assessment/interview history, JSON round-trip, themes and responsive layouts. The remaining-workspace suite also covers IndexedDB persistence, cancellation, partial-result updates, error states, large graphs, exact source navigation and mocked AI state/caching. Reports and screenshots are in `artifacts/`.

Optional live checks consume network/API quota:

```powershell
backend/.venv/Scripts/python.exe backend/check_connections.py
node scripts/test-live-api.mjs
# Explicitly opt into initial Gemini enrichment (uses provider quota):
node scripts/test-live-api.mjs --ai
```

## Implementation and limits

React/Vite, strict TypeScript, Zustand, React Flow, ELK and Shiki power the workspace. FastAPI, HTTPX, Pydantic and Tree-sitter power the API. Zod validates streamed/imported bundles. Version `1.0` bundles include the pinned commit, retained source, evidence, graphs, teaching material and progress.

Syntax analysis supports JavaScript and TypeScript. Dynamic dispatch, import aliases and cross-file call resolution can remain unresolved. Dependency walkthroughs do not prove runtime order; AI flows are explicitly inferred. Source-linked AI output still needs review. Provider failures retain the static workspace and display a warning.

Code displays 200 lines per page and evidence links open the correct page. Lessons show their actual source dependencies. Local assessments include file identification, reasoning, code comprehension, failure scenarios and static dependency traces. Written grading requires Gemini. Interview reports link the practiced topics to revision lessons.

On 11 December 2026, fresh live Gemini enrichment and explanation checks returned provider high-demand errors (HTTP 503). Earlier checks encountered daily quota exhaustion. No keys or environment settings were changed. Live AI success remains unverified until the configured provider is available; mocked tests do not establish live AI success. See `REMAINING_TASKS.md` for exact verification status. `node scripts/check-live-followups.mjs` performs a bounded live explanation/evaluation/interview check and stops on failure.

Default bounds: 20 MB downloaded archive, 40 MB expanded content, 250 relevant files, 150 KB per file, two concurrent jobs and 12 POST requests/minute per client IP. Graphs show up to 80 entities at a time; use filters/group expansion. Unsafe archives, links and device entries are rejected. Repository code is never installed or executed.

The architecture section loads a substantial graph-layout chunk on demand. No public deployment is configured. Production hosting needs an SPA fallback, `/api` reverse proxy, HTTPS, configured origins and server-side credentials. Anonymous limits are per process; use one worker unless shared limiting is added.
