import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Upload,
  FolderGit2,
  Check,
  X,
  GitBranch,
  RefreshCw,
} from "lucide-react";
import { Logo } from "../components/layout/Navbar";
import { Workspace } from "../components/workspace/Workspace";
import { useWorkspace } from "../store/workspace";
import { analyze, importBundle } from "../services/analysis";
import { parseBundle } from "../schemas/analysis";
import { loadLocal } from "../services/localStorage";
import { parseRepository } from "../features/repository/repositoryValidation";
import "../styles/workspace.css";
export function AnalysisPage() {
  const [params] = useSearchParams();
  const repo = parseRepository(params.get("repo") ?? "");
  const demo =
    useLocation().pathname === "/analyze/demo" || params.get("example") === "1";
  const { bundle, setBundle, clear } = useWorkspace();
  const [status, setStatus] = useState("idle"),
    [stage, setStage] = useState("Preparing analysis"),
    [events, setEvents] = useState<string[]>([]),
    [error, setError] = useState(""),
    [snapshot, setSnapshot] = useState<{
      branch: string;
      commitSha: string;
    } | null>(null),
    [counts, setCounts] = useState<{ files: number; skipped: number } | null>(
      null,
    ),
    [technologies, setTechnologies] = useState<string[]>([]),
    [attempt, setAttempt] = useState(0),
    [showWorkspace, setShowWorkspace] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const upload = useRef<HTMLInputElement>(null);
  const [restoredFromBrowser, setRestoredFromBrowser] = useState(false);
  useEffect(() => {
    try {
      document.documentElement.classList.toggle(
        "dark",
        localStorage.getItem("projecttrack-theme") === "dark",
      );
    } catch {
      /* preference optional */
    }
  }, []);
  useEffect(() => {
    let cancelled = false;
    let restoreWorkspace: (() => void) | undefined;
    const controller = new AbortController();
    abort.current = controller;
    async function start() {
      // Defer initiation until the subscription is mounted. StrictMode cleanup
      // cancels its probe before it can start a duplicate paid analysis.
      await Promise.resolve();
      if (cancelled) return;
      setRestoredFromBrowser(false);
      if (demo) {
        const previous = useWorkspace.getState();
        restoreWorkspace = () => useWorkspace.setState(previous);
        clear();
        setShowWorkspace(false);
        setStatus("loading-demo");
        fetch("/fixtures/field-notes.json", { signal: controller.signal })
          .then((r) => {
            if (!r.ok)
              throw new Error(
                "The demo bundle could not be loaded. Please retry.",
              );
            return r.json();
          })
          .then(async (data) => {
            if (!cancelled) {
              const example = parseBundle(data);
              const saved = await loadLocal(true).catch(() => null);
              if (cancelled) return;
              setRestoredFromBrowser(saved?.commitSha === example.commitSha);
              setBundle(
                saved?.commitSha === example.commitSha
                  ? {
                      ...example,
                      learningProgress: saved.learningProgress,
                      assessmentHistory: saved.assessmentHistory,
                      interviewHistory: saved.interviewHistory,
                    }
                  : example,
              );
              setShowWorkspace(true);
              setStatus("complete");
            }
          })
          .catch((e) => {
            if (!cancelled) {
              setError(e.message);
              setStatus("error");
            }
          });
      } else if (repo) {
        clear();
        setStatus("running");
        setShowWorkspace(false);
        setError("");
        setEvents([]);
        setSnapshot(null);
        setCounts(null);
        setTechnologies([]);
        analyze(repo, controller.signal, (event) => {
          if (cancelled || controller.signal.aborted) return;
          switch (event.type) {
            case "stage":
              setStage(String(event.data.stage));
              setEvents((v) => [...v, String(event.data.stage)]);
              break;
            case "snapshot":
              setSnapshot({
                branch: String(event.data.branch),
                commitSha: String(event.data.commitSha),
              });
              break;
            case "counts":
              setCounts({
                files: Number(event.data.files),
                skipped: Number(event.data.skipped),
              });
              break;
            case "technologies":
              setTechnologies(event.data.technologies as string[]);
              break;
            case "partial":
              setBundle(parseBundle(event.data));
              setStatus("partial");
              break;
            case "complete":
              {
                const complete = parseBundle(event.data);
                const current = useWorkspace.getState().bundle;
                if (current?.commitSha === complete.commitSha) {
                  useWorkspace.getState().update({
                    ...complete,
                    learningProgress: current.learningProgress,
                    assessmentHistory: current.assessmentHistory,
                    interviewHistory: current.interviewHistory,
                    generatedExplanations: {
                      ...complete.generatedExplanations,
                      ...current.generatedExplanations,
                    },
                  });
                } else setBundle(complete);
              }
              setStatus("complete");
              setShowWorkspace(true);
              break;
            case "error":
              setError(String(event.data.message));
              setStatus("error");
              break;
            case "warning":
              setEvents((v) => [...v, String(event.data.message)]);
              break;
          }
        }).catch((e) => {
          if (!cancelled) {
            setStatus(controller.signal.aborted ? "cancelled" : "error");
            if (!controller.signal.aborted)
              setError(
                e instanceof TypeError
                  ? "Could not connect to the analysis service. Make sure the ProjectTrack backend is running on port 8000."
                  : e instanceof Error
                    ? e.message
                    : "Analysis failed. Please retry.",
              );
          }
        });
      } else if (useWorkspace.getState().bundle) {
        setShowWorkspace(true);
        setStatus("complete");
      }
    }
    void start();
    return () => {
      cancelled = true;
      controller.abort();
      restoreWorkspace?.();
    };
  }, [repo, demo, attempt, setBundle, clear]);
  async function openImport(file?: File) {
    if (!file) return;
    abort.current?.abort();
    try {
      const imported = await importBundle(file);
      setRestoredFromBrowser(false);
      setBundle(imported);
      setStatus("complete");
      setShowWorkspace(true);
      setError("");
    } catch {
      setError(
        "This file is not a compatible ProjectTrack analysis. Check the JSON version, file size and source references.",
      );
    }
    if (upload.current) upload.current.value = "";
  }
  if (demo && status === "loading-demo")
    return (
      <main className="not-found" role="status">
        Opening demo workspace…
      </main>
    );
  if (bundle && showWorkspace)
    return (
      <Workspace
        status={status}
        restoredFromBrowser={restoredFromBrowser}
        analysisError={error}
        onCancel={() => {
          abort.current?.abort();
          setStatus("cancelled");
        }}
      />
    );
  return (
    <div className="analysis-entry">
      <header>
        <Link to="/">
          <Logo />
        </Link>
        <Link className="ws-text-link" to="/">
          <ArrowLeft size={15} /> Back to home
        </Link>
      </header>
      <main>
        <span className="ws-label">PROJECTTRACK / REPOSITORY FIELD GUIDE</span>
        <h1>
          {status === "running" || status === "partial"
            ? "Connecting the dots."
            : status === "cancelled"
              ? "Analysis cancelled."
              : status === "error"
                ? "Let’s get you unstuck."
                : "Understand your repository."}
        </h1>
        <p className="ws-intro">
          {repo ??
            "Open an exported analysis, restore local work, or explore the clearly labeled example."}
        </p>
        {snapshot && (
          <div className="snapshot-meta">
            <GitBranch size={14} />
            {snapshot.branch}
            <code>{snapshot.commitSha.slice(0, 12)}</code>
          </div>
        )}
        {(status === "running" || status === "partial") && (
          <>
            <div
              className="analysis-pipeline"
              aria-label="Conceptual processing illustration"
            >
              {["Source", "Parsing", "Graph", "Understanding"].map((v, i) => (
                <div key={v}>
                  <span
                    className={
                      i === Math.min(events.length - 1, 3) ? "active" : ""
                    }
                  >
                    <FolderGit2 size={23} />
                  </span>
                  <small>{v}</small>
                </div>
              ))}
            </div>
            <p className="analysis-current" role="status">
              {stage}
            </p>
            <progress aria-label="Analysis in progress" />
            <ol className="analysis-event-log">
              {events.map((event, i) => (
                <li key={`${i}-${event}`}>
                  <Check size={14} />
                  {event}
                </li>
              ))}
            </ol>
            {counts && (
              <p>
                {counts.files} retained files · {counts.skipped} skipped
              </p>
            )}
            {technologies.length > 0 && (
              <div className="detected-technologies">
                {technologies.map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </div>
            )}
            <div className="ws-actions">
              <button
                className="ws-button"
                onClick={() => {
                  abort.current?.abort();
                  setStatus("cancelled");
                }}
              >
                <X size={16} /> Cancel analysis
              </button>
              {bundle && (
                <button
                  className="ws-button primary"
                  onClick={() => setShowWorkspace(true)}
                >
                  Explore partial results
                </button>
              )}
            </div>
          </>
        )}
        {error && (
          <p role="alert" className="ws-error">
            {error}
          </p>
        )}
        {(status === "error" || status === "cancelled") && (
          <div className="ws-actions">
            <button
              className="ws-button primary"
              onClick={() => setAttempt((a) => a + 1)}
            >
              <RefreshCw size={16} /> Retry analysis
            </button>
            {bundle && (
              <button
                className="ws-button"
                onClick={() => setShowWorkspace(true)}
              >
                Open retained partial analysis
              </button>
            )}
          </div>
        )}
        {demo && !bundle && status === "complete" && (
          <button
            className="ws-button primary"
            onClick={() => setAttempt((a) => a + 1)}
          >
            Restart demo
          </button>
        )}
        {!demo && status !== "running" && status !== "partial" && (
          <section className="analysis-options">
            <button
              className="ws-button"
              onClick={() => upload.current?.click()}
            >
              <Upload size={16} /> Import analysis JSON
            </button>
            <button
              className="ws-button"
              onClick={() => {
                void loadLocal()
                  .then((saved) => {
                    if (!saved) {
                      setError("No analysis is saved in this browser.");
                      return;
                    }
                    setBundle(saved);
                    setRestoredFromBrowser(true);
                    setError("");
                    setShowWorkspace(true);
                    setStatus("complete");
                  })
                  .catch((e) => setError(e.message));
              }}
            >
              Restore saved analysis
            </button>
            <Link className="ws-text-link" to="/analyze/demo">
              Explore the Field Notes example →
            </Link>
          </section>
        )}
        <input
          ref={upload}
          className="sr-only"
          type="file"
          accept=".json,application/json"
          aria-label="Import analysis bundle"
          onChange={(e) => void openImport(e.target.files?.[0])}
        />
        <p className="analysis-privacy">
          Public repositories only. Source is inspected, never executed.
          Analysis uses bounded memory and is not retained on the server. AI
          enrichment sends selected redacted source to Gemini when configured.
          Follow-up AI requests run when you choose them.
        </p>
      </main>
    </div>
  );
}
