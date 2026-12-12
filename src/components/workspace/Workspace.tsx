import { lazy, Suspense, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  Boxes,
  Code2,
  Compass,
  Download,
  ExternalLink,
  FileQuestion,
  GitBranch,
  Layers,
  Menu,
  MessageSquare,
  Moon,
  PanelLeftClose,
  Route,
  Save,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import { Logo } from "../layout/Navbar";
import { useWorkspace } from "../../store/workspace";
import type { Section } from "../../schemas/analysis";
import { clearLocal, saveLocal } from "../../services/localStorage";
import {
  documentation,
  download,
  exportBundle,
  interviewReport,
} from "../../features/analysis/exports";
import { Inspector } from "./Common";
const Overview = lazy(() => import("../../features/overview/Overview"));
const Architecture = lazy(
  () => import("../../features/architecture/Architecture"),
);
const SystemFlows = lazy(
  () => import("../../features/system-flows/SystemFlows"),
);
const CodeExplorer = lazy(
  () => import("../../features/code-explorer/CodeExplorer"),
);
const Learning = lazy(() => import("../../features/learning/Learning"));
const Assessments = lazy(
  () => import("../../features/assessments/Assessments"),
);
const Interview = lazy(() => import("../../features/interview/Interview"));
const Resources = lazy(() => import("../../features/resources/Resources"));
const pages = {
  overview: Overview,
  architecture: Architecture,
  flows: SystemFlows,
  code: CodeExplorer,
  learn: Learning,
  assessments: Assessments,
  interview: Interview,
  resources: Resources,
};
const navigation = [
  { id: "overview", title: "Overview", icon: Compass },
  { id: "architecture", title: "Architecture", icon: Boxes },
  { id: "flows", title: "System flows", icon: Route },
  { id: "code", title: "Code explorer", icon: Code2 },
  { id: "learn", title: "Learning path", icon: Layers },
  { id: "assessments", title: "Assessments", icon: FileQuestion },
  { id: "interview", title: "Mock interview", icon: MessageSquare },
  { id: "resources", title: "Resources", icon: BookOpen },
] as const;
export function Workspace({
  status = "complete",
  analysisError = "",
  onCancel,
  restoredFromBrowser = false,
}: {
  status?: string;
  analysisError?: string;
  onCancel?: () => void;
  restoredFromBrowser?: boolean;
}) {
  const { bundle, section, navigate, clear } = useWorkspace();
  const [collapsed, setCollapsed] = useState(false),
    [mobile, setMobile] = useState(false),
    [exports, setExports] = useState(false),
    [notice, setNotice] = useState(""),
    [remember, setRemember] = useState(restoredFromBrowser),
    [dark, setDark] = useState(() =>
      document.documentElement.classList.contains("dark"),
    );
  useEffect(() => {
    if (!remember || !bundle) return;
    const timeout = setTimeout(() => {
      void saveLocal(bundle).catch((e) => setNotice(e.message));
    }, 500);
    return () => clearTimeout(timeout);
  }, [bundle, remember]);
  if (!bundle) return null;
  const Page = pages[section];
  function go(id: Section) {
    navigate(id);
    setMobile(false);
  }
  return (
    <div className={`workspace ${collapsed ? "sidebar-collapsed" : ""}`}>
      <a href="#workspace-main" className="skip-link">
        Skip to workspace content
      </a>
      <header className="workspace-header">
        <button
          className="ws-icon workspace-mobile-toggle"
          aria-label="Open workspace navigation"
          onClick={() => setMobile(true)}
        >
          <Menu size={19} />
        </button>
        <Link to="/">
          <Logo />
        </Link>
        <div className="workspace-repository">
          <strong>
            {bundle.repository.replace("https://github.com/", "")}
          </strong>
          <span>
            <GitBranch size={12} />
            {bundle.branch}
            <code>{bundle.commitSha.slice(0, 8)}</code>
          </span>
        </div>
        <span className="workspace-status">
          {bundle.fixture
            ? "Demo project"
            : status === "partial"
              ? "Partial analysis"
              : status === "cancelled"
                ? "Generation cancelled"
                : status === "error"
                  ? "Partial analysis retained"
                  : "Analysis ready"}
        </span>
        <div className="workspace-header-actions">
          {!bundle.fixture && (
            <a
              className="ws-icon"
              href={bundle.repository}
              target="_blank"
              rel="noreferrer"
              aria-label="Open repository on GitHub"
            >
              <ExternalLink size={17} />
            </a>
          )}
          <button
            className="ws-button"
            onClick={() => setExports(!exports)}
            aria-expanded={exports}
          >
            <Download size={15} /> Export
          </button>
          <button
            className="ws-icon"
            aria-label={`Switch to ${dark ? "light" : "dark"} theme`}
            onClick={() => {
              const next = !dark;
              setDark(next);
              document.documentElement.classList.toggle("dark", next);
              try {
                localStorage.setItem(
                  "projecttrack-theme",
                  next ? "dark" : "light",
                );
              } catch {
                /* optional preference */
              }
            }}
          >
            {dark ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          <Link className="ws-button another-repo" to="/">
            New repository
          </Link>
        </div>
      </header>
      {bundle.fixture && (
        <div className="fixture-banner">
          <strong>Demo project</strong> — You’re exploring a pre-analyzed
          example repository.{" "}
          <Link to="/?focus=repository#repository">
            Analyze your repository →
          </Link>
        </div>
      )}
      {status === "partial" && (
        <div className="workspace-notice" role="status">
          Source analysis is ready. AI enrichment is still running.{" "}
          <button className="ws-button" onClick={onCancel}>
            Cancel enrichment
          </button>
        </div>
      )}
      {analysisError && (
        <div className="workspace-notice" role="alert">
          {analysisError} Your retained analysis remains available.
        </div>
      )}
      {exports && (
        <section className="export-panel" aria-label="Export and local storage">
          <header>
            <h2>Your analysis, on your device.</h2>
            <button
              className="ws-icon"
              aria-label="Close export panel"
              onClick={() => setExports(false)}
            >
              <X size={18} />
            </button>
          </header>
          <p>
            Downloads contain repository source code and your answers. Review
            them before sharing. JSON preserves the complete workspace and
            progress.
          </p>
          <div className="ws-actions">
            <button
              className="ws-button primary"
              onClick={() => exportBundle(bundle)}
            >
              Download complete JSON
            </button>
            <button
              className="ws-button"
              onClick={() =>
                download(
                  "projecttrack-architecture.md",
                  documentation(bundle),
                  "text/markdown",
                )
              }
            >
              Architecture Markdown
            </button>
            <button
              className="ws-button"
              onClick={() => {
                go("architecture");
                setExports(false);
              }}
            >
              Diagram SVG export
            </button>
            <button className="ws-button" onClick={() => window.print()}>
              Print learning notes
            </button>
            <button
              className="ws-button"
              onClick={() =>
                download(
                  "projecttrack-interview.md",
                  interviewReport(bundle),
                  "text/markdown",
                )
              }
            >
              Interview report
            </button>
          </div>
          <label className="remember-analysis">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => {
                setRemember(e.target.checked);
                if (e.target.checked)
                  void saveLocal(bundle)
                    .then(() => setNotice("Analysis saved in this browser."))
                    .catch((err) => setNotice(err.message));
              }}
            />
            <Save size={15} /> Keep this analysis and future progress in this
            browser (optional)
          </label>
          <button
            className="ws-button"
            onClick={() => {
              setRemember(false);
              void clearLocal(bundle.fixture)
                .then(() => {
                  clear();
                })
                .catch((e) => setNotice(e.message));
            }}
          >
            <Trash2 size={15} /> Clear local analysis and progress
          </button>
        </section>
      )}
      {notice && (
        <div className="workspace-notice" role="status">
          {notice}
          <button onClick={() => setNotice("")} aria-label="Dismiss notice">
            <X size={14} />
          </button>
        </div>
      )}
      <div className="workspace-body">
        <aside
          className={`workspace-sidebar ${mobile ? "mobile-open" : ""}`}
          aria-label="Workspace navigation"
        >
          <div className="sidebar-controls">
            <span className="ws-label">YOUR FIELD GUIDE</span>
            <button
              className="ws-icon"
              aria-label={
                mobile
                  ? "Close workspace navigation"
                  : collapsed
                    ? "Expand sidebar"
                    : "Collapse sidebar"
              }
              onClick={() =>
                mobile ? setMobile(false) : setCollapsed(!collapsed)
              }
            >
              {mobile ? <X size={17} /> : <PanelLeftClose size={17} />}
            </button>
          </div>
          <nav>
            {navigation.map((item, i) => (
              <div key={item.id}>
                {(i === 0 || i === 4) && (
                  <span className="sidebar-group ws-label">
                    {i === 0 ? "EXPLORE" : "LEARN"}
                  </span>
                )}
                <button
                  className={section === item.id ? "active" : ""}
                  onClick={() => go(item.id)}
                  title={item.title}
                  aria-current={section === item.id ? "page" : undefined}
                >
                  <item.icon size={17} />
                  <span>{item.title}</span>
                </button>
              </div>
            ))}
          </nav>
          <div className="sidebar-progress">
            <span className="ws-label">YOUR PROGRESS</span>
            <strong>
              {bundle.learningProgress.studied.length} /{" "}
              {bundle.learningModules.length} studied
            </strong>
            <progress
              value={bundle.learningProgress.studied.length}
              max={Math.max(bundle.learningModules.length, 1)}
            />
            <small>
              {bundle.learningProgress.mastered.length} knowledge checks
              demonstrated
            </small>
            <span>Stored on your device only.</span>
          </div>
        </aside>
        {mobile && (
          <button
            className="sidebar-backdrop"
            aria-label="Close navigation"
            onClick={() => setMobile(false)}
          />
        )}
        <main id="workspace-main" className="workspace-main">
          <Suspense
            fallback={
              <div className="ws-empty" role="status">
                Loading workspace section…
              </div>
            }
          >
            <Page />
          </Suspense>
          {bundle.analysisWarnings.length > 0 && (
            <details className="workspace-warnings">
              <summary>
                Analysis notes and limitations ({bundle.analysisWarnings.length}
                )
              </summary>
              {bundle.analysisWarnings.map((w, i) => (
                <p key={i}>{w}</p>
              ))}
            </details>
          )}
        </main>
        <Inspector />
      </div>
      <div className="print-notes">
        <h1>
          ProjectTrack {bundle.fixture ? "demo example" : ""} learning notes
        </h1>
        <p>
          {bundle.repository} · {bundle.commitSha}
        </p>
        {bundle.learningModules.map((m) => (
          <article key={m.id}>
            <h2>{m.title}</h2>
            <p>{m.explanation}</p>
            <p>{m.application}</p>
            <p>{m.tradeoff}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
