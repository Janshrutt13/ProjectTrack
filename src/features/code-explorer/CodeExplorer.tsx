import { useEffect, useState } from "react";
import type { ThemedToken } from "shiki";
import { highlight } from "../../services/highlighter";
import { Copy, Search } from "lucide-react";
import { useWorkspace } from "../../store/workspace";
import {
  Empty,
  AIAssist,
  GitHubSource,
} from "../../components/workspace/Common";
export default function CodeExplorer() {
  const {
    bundle,
    fileId,
    openCode,
    openLesson,
    navigate,
    codeRange: range,
    setCodeRange: setRange,
  } = useWorkspace();
  const [query, setQuery] = useState(""),
    [highlighted, setHighlighted] = useState<{
      id: string;
      tokens: ThemedToken[][];
    }>({ id: "", tokens: [] }),
    [mode, setMode] = useState("Beginner"),
    [pagination, setPagination] = useState({ selection: "", page: 0 }),
    [copied, setCopied] = useState("");
  const file =
    bundle?.importantCode.find((f) => f.id === fileId) ??
    bundle?.importantCode[0];
  useEffect(() => {
    if (!file) return;
    let stale = false;
    highlight(file.content, {
      lang:
        file.language === "tsx"
          ? "tsx"
          : file.language === "typescript"
            ? "typescript"
            : file.language === "javascript"
              ? "javascript"
              : file.language === "json"
                ? "json"
                : "text",
      theme: "github-dark",
    })
      .then((result) => {
        if (!stale) setHighlighted({ id: file.id, tokens: result.tokens });
      })
      .catch(() => {
        if (!stale) setHighlighted({ id: file.id, tokens: [] });
      });
    return () => {
      stale = true;
    };
  }, [file]);
  if (!bundle || !file)
    return (
      <Empty title="No retained source files">
        The repository may use an unsupported language or exceed the file
        filters.
      </Empty>
    );
  const module = bundle.learningModules.find((m) =>
    m.nodeIds.includes(file.id),
  );
  const tokens = highlighted.id === file.id ? highlighted.tokens : [];
  const lines = file.content.split("\n"),
    pageSize = 200;
  const selection = `${file.id}:${range?.join(":") ?? "all"}`;
  const page = Math.min(
    Math.max(0, Math.ceil(lines.length / pageSize) - 1),
    pagination.selection === selection
      ? pagination.page
      : Math.floor(((range?.[0] ?? 1) - 1) / pageSize),
  );
  const offset = page * pageSize;
  const evidence = range
    ? bundle.evidence
        .filter(
          (e) =>
            e.path === file.path &&
            e.startLine === range[0] &&
            e.endLine === range[1],
        )
        .map((e) => e.id)
    : file.evidenceIds;
  return (
    <div className="ws-page code-page">
      <span className="ws-label">EXPLORE / IMPORTANT CODE</span>
      <h1>Read with a reason.</h1>
      <div className="code-layout">
        <aside className="code-file-list">
          <label>
            <Search size={15} />
            <input
              aria-label="Search files"
              placeholder="Find a file…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          {bundle.importantCode
            .filter((f) => f.path.toLowerCase().includes(query.toLowerCase()))
            .map((f) => (
              <button
                className={file.id === f.id ? "active" : ""}
                key={f.id}
                onClick={() => {
                  openCode(f.id);
                  setRange(null);
                }}
              >
                <span>{f.path}</span>
                <small>{f.role}</small>
              </button>
            ))}
        </aside>
        <div className="code-main">
          <header>
            <span className="ws-mono">{file.path}</span>
            <button
              className="ws-icon"
              aria-label="Copy source code"
              onClick={() => {
                void navigator.clipboard
                  .writeText(file.content)
                  .then(() => setCopied("Copied source."))
                  .catch(() =>
                    setCopied(
                      "Clipboard unavailable; select and copy the source text.",
                    ),
                  );
              }}
            >
              <Copy size={16} />
            </button>
          </header>
          {copied && <p role="status">{copied}</p>}
          <div className="symbol-list">
            <button
              className={!range ? "active" : ""}
              onClick={() => setRange(null)}
            >
              Whole file
            </button>
            {file.symbols.map((s, i) => (
              <button
                key={`${s.name}-${i}`}
                className={range?.[0] === s.startLine ? "active" : ""}
                onClick={() => setRange([s.startLine, s.endLine])}
              >
                {s.name} <small>L{s.startLine}</small>
              </button>
            ))}
          </div>
          <pre
            className="source-code"
            tabIndex={0}
            aria-label={`Source code for ${file.path}`}
          >
            <code>
              {lines
                .slice(offset, offset + pageSize)
                .map((line, localIndex) => {
                  const i = offset + localIndex;
                  return (
                    <span
                      key={i}
                      className={`source-line ${range && i + 1 >= range[0] && i + 1 <= range[1] ? "highlighted" : ""}`}
                    >
                      <span className="line-number" aria-hidden="true">
                        {i + 1}
                      </span>
                      <span>
                        {tokens[i]?.map((token, j) => (
                          <span key={j} style={{ color: token.color }}>
                            {token.content}
                          </span>
                        )) ?? line}
                        {!line ? " " : null}
                      </span>
                    </span>
                  );
                })}
            </code>
          </pre>
          {lines.length > pageSize && (
            <nav className="ws-actions" aria-label="Source pages">
              <button
                className="ws-button"
                disabled={page === 0}
                onClick={() => setPagination({ selection, page: page - 1 })}
              >
                Previous source page
              </button>
              <span>
                Lines {offset + 1}–{Math.min(offset + pageSize, lines.length)}{" "}
                of {lines.length}
              </span>
              <button
                className="ws-button"
                disabled={offset + pageSize >= lines.length}
                onClick={() => setPagination({ selection, page: page + 1 })}
              >
                Next source page
              </button>
            </nav>
          )}
          <GitHubSource path={file.path} line={range?.[0]} />
        </div>
      </div>
      <div className="code-explanation-panel">
        <div>
          <span className="ws-label">WHY THIS FILE MATTERS</span>
          <h2>{file.role}</h2>
          {file.reasons.map((reason) => (
            <p key={reason}>{reason}</p>
          ))}
          <div className="ws-actions">
            {module && (
              <button
                className="ws-button"
                onClick={() => openLesson(module.id)}
              >
                Study this boundary
              </button>
            )}
            <button
              className="ws-button"
              onClick={() => navigate("architecture")}
            >
              Explore architecture
            </button>
          </div>
        </div>
        <div>
          <label>
            Explanation level
            <select value={mode} onChange={(e) => setMode(e.target.value)}>
              <option>Beginner</option>
              <option>Intermediate</option>
              <option>Advanced</option>
            </select>
          </label>
          <p>
            {mode === "Beginner"
              ? "Start with the file’s imports: they identify the tools and modules it uses. Then read the selected function from its inputs to its return value."
              : mode === "Intermediate"
                ? "Trace the exports and resolved imports. Look for side effects, error boundaries and coupling between modules."
                : "Inspect concurrency, failure recovery, complexity and trust boundaries. Static imports alone do not establish these properties."}
          </p>
          <AIAssist
            ids={evidence.length ? evidence : file.evidenceIds}
            question={`Explain ${range ? `lines ${range[0]}–${range[1]} of ` : ""}${file.path} at ${mode} level. Describe inputs, outputs, resolvable dependencies, error handling and limitations. Do not invent callers.`}
          />
        </div>
      </div>
    </div>
  );
}
