# ProjectTrack

Explore the architecture of a public JavaScript or TypeScript repository, follow dependencies to their source lines, and practice explaining how the system works.

[Try the demo](#try-the-demo) · [Run the API](#analyze-a-repository) · [Configuration](#configuration) · [Development](#development)

![ProjectTrack landing page with the repository input and interactive software layers](docs/projecttrack.png)

## Try the demo

From the repository root, use Node.js 22.12+ and npm to start the frontend.

```sh
npm ci
npm run dev
```

Open [Field Notes](http://127.0.0.1:5173/analyze/demo). The demo runs entirely in the browser using a bundled analysis. It works without an API key or a backend server.

**Try following a saved note.** Open **System flows**, play the save sequence, then inspect `server/notes.service.ts` in **Code explorer**. The service writes to the database before publishing a job. What happens if publication fails? Use the lesson and interview rubric to check your explanation.

| Workspace | What you can do |
| --- | --- |
| Architecture | Switch between system, component and dependency views. Select a connection to inspect its evidence. |
| System flows and code | Step through a request and jump to highlighted lines at the analyzed commit. |
| Learning path | Study concepts in context, mark lessons as studied and track knowledge checks separately. |
| Assessments and interviews | Answer local quizzes, review written responses against rubrics and export a practice report. |
| Export and restore | Save a complete JSON bundle, download Markdown notes or export an SVG diagram. |

## Analyze a repository

Keep the frontend running. In a second terminal, use Python 3.11–3.13 from the repository root.

**Windows PowerShell**

```powershell
py -m venv backend/.venv
backend/.venv/Scripts/python.exe -m pip install -r backend/requirements.txt
backend/.venv/Scripts/python.exe -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000
```

**macOS or Linux**

```sh
python3 -m venv backend/.venv
backend/.venv/bin/python -m pip install -r backend/requirements.txt
backend/.venv/bin/python -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000
```

Visit [ProjectTrack](http://127.0.0.1:5173/) and enter a public GitHub URL or an owner and repository such as `sindresorhus/p-limit`. Select **Analyze repository**. The API retrieves a pinned snapshot and streams progress to the browser. Static results remain available if optional AI enrichment fails.

### Backend build commands

For a Python web service, select Python 3.13 to match the Docker image. Run `python -m pip install -r requirements.txt` from either directory below. The root file includes [backend/requirements.txt](backend/requirements.txt).

| Working directory | Start command for a host that provides `PORT` |
| --- | --- |
| Repository root | `python -m uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port $PORT` |
| `backend/` | `python -m uvicorn app.main:app --host 0.0.0.0 --port $PORT` |

For Docker, run `docker build -t projecttrack-api ./backend` from the repository root. The image listens on port 8000. Use `/api/health` for the health check.

### Configuration

Static analysis works with the defaults. To enable optional services or change limits, copy [backend/.env.example](backend/.env.example) to `backend/.env` on first setup and restart the API after edits. Keep credentials on the server and out of version control and `VITE_*` variables.

| Variable | Purpose |
| --- | --- |
| `GITHUB_TOKEN` | Optional GitHub API authentication for a higher request allowance. Only public repositories are supported. |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Enable enrichment, source explanations, written feedback and adaptive interview questions with a compatible model. |
| `CORS_ORIGINS` | Comma-separated frontend origins. Defaults to localhost and 127.0.0.1 on port 5173. |
| `AI_MAX_REQUESTS_PER_HOUR`, `AI_MAX_CONTEXT_CHARS`, `AI_MAX_OUTPUT_TOKENS` | Bound provider usage, input context and output length. |
| `MAX_ARCHIVE_BYTES`, `MAX_EXTRACTED_BYTES`, `MAX_SOURCE_FILES`, `MAX_FILE_BYTES` | Limit archive and file processing. |
| `MAX_CONCURRENT_ANALYSES`, `RATE_LIMIT_PER_MINUTE` | Bound concurrent jobs and requests per client IP. |

### Source handling and limits

- The API reads repository files in memory without installing dependencies or executing project code. Default limits include a 20 MB archive, 40 MB expanded content, 250 source files and 150 KB per file.
- When Gemini is configured, initial enrichment and requested follow-ups can send selected source snippets to the provider. Automated redaction can miss sensitive content.
- Graph edges reflect static source evidence. Dynamic imports, aliases and runtime dispatch can leave gaps. Inferred walkthroughs describe possible execution paths.
- Progress stays in memory unless you enable browser storage or export it. Demo progress has its own storage slot. To reopen a saved project or import JSON, visit [the workspace](http://127.0.0.1:5173/analyze). Exports include retained source and written answers.

## Development

The React and TypeScript frontend uses Zustand for workspace state, React Flow and ELK for diagrams, and Shiki for source highlighting. The FastAPI backend parses JavaScript and TypeScript with Tree-sitter. Pydantic and Zod validate the versioned analysis bundle.

| Path | Responsibility |
| --- | --- |
| [src/features](src/features) | Landing page and workspace views |
| [src/services](src/services) | Streaming API client, imports and browser persistence |
| [src/schemas/analysis.ts](src/schemas/analysis.ts) | Client-side bundle validation |
| [backend/app](backend/app) | Snapshot retrieval, analysis, AI integration and API routes |
| [backend/tests/fixtures/field-notes](backend/tests/fixtures/field-notes) | Controlled source for the demo |
| [scripts](scripts) | Browser checks and integration diagnostics |

### Checks

Run these commands from the root with the backend virtual environment activated (`backend\.venv\Scripts\Activate.ps1` on PowerShell or `source backend/.venv/bin/activate` on macOS/Linux).

```sh
npm run lint
npm test
npm run build
python -m pytest backend/tests -q
```

With Chrome installed and the frontend running, exercise the landing page, demo, workspace and mocked provider responses.

```sh
node scripts/browser-check.mjs
node scripts/check-branched-menu.mjs
node scripts/demo-check.mjs
node scripts/workspace-check.mjs
node scripts/remaining-workspace-check.mjs
```

Browser reports and screenshots go to `artifacts/`. With both servers running, use `node scripts/check-local-origins.mjs` to verify origin handling. The optional `node scripts/test-live-api.mjs --ai` and `node scripts/check-live-followups.mjs` checks consume provider quota.

After editing the demo source or [teaching notes](backend/demo_content.py), run `python backend/generate_fixture.py` and commit the regenerated [demo bundle](public/fixtures/field-notes.json) alongside the changes.

### Troubleshooting

| Symptom | What to check |
| --- | --- |
| Port already in use | Check the [API health endpoint](http://127.0.0.1:8000/api/health) and the frontend before starting another instance. Stop an existing server with Ctrl+C in its terminal. |
| Origin rejected | Open the frontend on port 5173. If you use another origin, add its full URL to `CORS_ORIGINS` and restart the API. |
| Analysis service unreachable | Confirm that the API is listening on 127.0.0.1 port 8000. Vite proxies `/api` to that address. |
| AI enrichment unavailable | Verify the server key, model access and provider quota. The static workspace can still be explored. |

For deployment, serve `dist/` with a single-page fallback, proxy `/api` to FastAPI over a trusted connection, and configure HTTPS and allowed origins. Request limits are per process.

