import { useEffect, useRef, useState, type ReactNode } from "react";
import { ExternalLink, BookOpen, X } from "lucide-react";
import { useWorkspace } from "../../store/workspace";
import { requestAI } from "../../services/analysis";
import { sourceUrl } from "../../features/analysis/exports";
import { cacheKey } from "../../services/cacheKey";
import { Link } from "react-router-dom";
import type { Explanation } from "../../schemas/analysis";
export function Empty({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="ws-empty">
      <BookOpen size={32} strokeWidth={1} />
      <h2>{title}</h2>
      <p>{children}</p>
    </div>
  );
}
export function EvidenceLinks({ ids }: { ids: string[] }) {
  const { bundle, openCode } = useWorkspace();
  if (!bundle) return null;
  return (
    <div className="evidence-list">
      {ids.slice(0, 8).map((id) => {
        const e = bundle.evidence.find((e) => e.id === id);
        const file = bundle.importantCode.find((f) => f.path === e?.path);
        if (!e || !file) return null;
        return (
          <button
            key={id}
            onClick={() => openCode(file.id, [e.startLine, e.endLine])}
            title={e.explanation}
          >
            {e.path}
            <span>
              L{e.startLine}–{e.endLine}
            </span>
          </button>
        );
      })}
    </div>
  );
}
export function AIAssist({
  action = "explain",
  ids,
  question,
  answer = "",
  history = [],
  onResult,
}: {
  action?: string;
  ids: string[];
  question: string;
  answer?: string;
  history?: string[];
  onResult?: (text: string, followUp: string, result: Explanation) => void;
}) {
  const { bundle, cache } = useWorkspace();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [resultKey, setResultKey] = useState("");
  const [digest, setDigest] = useState({ signature: "", key: "" });
  const abort = useRef<AbortController | null>(null);
  const signature = JSON.stringify([
    action,
    ids,
    question,
    answer,
    history,
    bundle?.learningProgress.difficulty,
    bundle?.commitSha,
  ]);
  useEffect(() => {
    let cancelled = false;
    void cacheKey(signature).then((key) => {
      if (!cancelled) setDigest({ signature, key });
    });
    return () => {
      cancelled = true;
      abort.current?.abort();
    };
  }, [signature]);
  if (!bundle) return null;
  if (bundle.fixture) {
    const references = [
      ...new Set(
        ids.map((id) => bundle.evidence.find((e) => e.id === id)?.path),
      ),
    ].flatMap((path) => {
      const reference = bundle.generatedExplanations[`demo:${path}`];
      return reference ? [reference] : [];
    });
    const evaluation = action === "evaluate" || action === "interview";
    return (
      <div className="ai-assist">
        <details className="ws-prose ai-result">
          <summary>
            {evaluation
              ? "Review demo reference and rubric"
              : "Explore prewritten explanation"}
          </summary>
          <p className="ws-label">
            Demo reference · prepared from the bundled source
          </p>
          {evaluation && (
            <p>
              This is self-review, not live grading. Compare your answer with
              the question’s rubric and the source notes below.
            </p>
          )}
          {references.map((reference) => (
            <section key={reference.title}>
              <h3>{reference.title}</h3>
              <p>{reference.text}</p>
              {reference.rubricFeedback.map((text) => (
                <p key={text}>{text}</p>
              ))}
              <EvidenceLinks ids={reference.evidenceIds} />
              <p>
                <strong>Practice scenario:</strong> {reference.followUp}
              </p>
            </section>
          ))}
          {!references.length && (
            <p>No prewritten explanation is available for this selection.</p>
          )}
          <p>
            Custom AI explanations, grading and adaptive follow-ups require your
            own repository analysis.{" "}
            <Link to="/?focus=repository#repository">
              Analyze your repository →
            </Link>
          </p>
        </details>
      </div>
    );
  }
  const key = digest.signature === signature ? digest.key : "";
  const result =
    resultKey === key || bundle.generatedExplanations[key]
      ? bundle.generatedExplanations[key]
      : undefined;
  async function generate() {
    if (!bundle) return;
    const cached = bundle.generatedExplanations[key];
    if (cached) {
      setResultKey(key);
      onResult?.(
        cached.text + "\n" + cached.rubricFeedback.join("\n"),
        cached.followUp,
        cached,
      );
      return;
    }
    setBusy(true);
    setError("");
    const controller = new AbortController();
    abort.current = controller;
    try {
      const result = await requestAI(
        action,
        bundle,
        ids,
        question,
        answer,
        history,
        controller.signal,
      );
      if (
        controller.signal.aborted ||
        useWorkspace.getState().bundle?.commitSha !== bundle.commitSha
      )
        return;
      cache(key, result);
      setResultKey(key);
      onResult?.(
        result.text + "\n" + result.rubricFeedback.join("\n"),
        result.followUp,
        result,
      );
    } catch (e) {
      if (!controller.signal.aborted)
        setError(e instanceof Error ? e.message : "AI assistance failed.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="ai-assist">
      <button
        className="ws-button"
        disabled={busy || !key || !ids.length}
        onClick={generate}
      >
        {busy
          ? "Checking source and generating…"
          : action === "evaluate"
            ? "Evaluate written answer"
            : action === "interview"
              ? "Get adaptive follow-up"
              : "Request grounded AI explanation"}
      </button>
      {busy && (
        <button
          className="ws-button"
          onClick={() => {
            abort.current?.abort();
            setBusy(false);
          }}
        >
          Cancel AI request
        </button>
      )}
      <small>
        On request only. Selected redacted source is sent to the configured
        Gemini provider.
      </small>
      {error && (
        <p className="ws-error" role="alert">
          {error}
        </p>
      )}
      {result && (
        <div className="ws-prose ai-result">
          <span className="ws-label">
            {result.classification} · AI interpretation
          </span>
          <h3>{result.title}</h3>
          <p>{result.text}</p>
          {result.rubricFeedback.map((f, i) => (
            <p key={i}>{f}</p>
          ))}
          <EvidenceLinks ids={result.evidenceIds} />
        </div>
      )}
    </div>
  );
}
export function Inspector() {
  const {
    bundle,
    selectedNode,
    selectedEdge,
    selectNode,
    selectEdge,
    openCode,
    openLesson,
    openFlow,
    openDependencies,
    openAssessment,
  } = useWorkspace();
  if (!bundle) return null;
  const node =
    bundle.architecture.nodes.find((n) => n.id === selectedNode) ||
    bundle.knowledgeGraph.nodes.find((n) => n.id === selectedNode);
  const edge =
    bundle.architecture.edges.find((e) => e.id === selectedEdge) ||
    bundle.knowledgeGraph.edges.find((e) => e.id === selectedEdge);
  if (!node && !edge) return null;
  const item = node ?? edge!;
  const lesson = bundle.learningModules.find(
    (m) =>
      m.nodeIds.includes(node?.id ?? "") ||
      m.nodeIds.includes(node?.fileId ?? ""),
  );
  const flow = bundle.systemFlows.find((f) =>
    f.steps.some((s) => s.nodeId === node?.id || s.nodeId === node?.fileId),
  );
  return (
    <aside className="ws-inspector" aria-label="Contextual inspector">
      <header>
        <span className="ws-label">
          {node ? "COMPONENT NOTES" : "RELATIONSHIP NOTES"}
        </span>
        <button
          className="ws-icon"
          aria-label="Close inspector"
          onClick={() => {
            selectNode(null);
            selectEdge(null);
          }}
        >
          <X size={18} />
        </button>
      </header>
      <span className={`evidence-tag ${item.classification}`}>
        {item.classification}
      </span>
      <h2>{node?.label ?? edge?.type}</h2>
      <p>{node?.responsibility ?? edge?.explanation}</p>
      {edge && (
        <p className="ws-mono">
          {bundle.knowledgeGraph.nodes.find((n) => n.id === edge.source)?.label}{" "}
          →{" "}
          {bundle.knowledgeGraph.nodes.find((n) => n.id === edge.target)?.label}
        </p>
      )}
      <h3>Source evidence</h3>
      <EvidenceLinks ids={item.evidenceIds} />
      {node && (
        <>
          <h3>Connected components</h3>
          {bundle.architecture.edges
            .filter((e) => e.source === node.id || e.target === node.id)
            .map((e) => (
              <button
                className="inspector-relation"
                key={e.id}
                onClick={() => selectEdge(e.id)}
              >
                {
                  bundle.architecture.nodes.find(
                    (n) =>
                      n.id === (e.source === node.id ? e.target : e.source),
                  )?.label
                }
                <span>{e.type}</span>
              </button>
            ))}
        </>
      )}
      <div className="ws-actions">
        {node?.fileId && (
          <button className="ws-button" onClick={() => openCode(node.fileId!)}>
            View implementation
          </button>
        )}
        {node && (
          <button
            className="ws-button"
            onClick={() => openDependencies(node.fileId ?? node.id)}
          >
            Explore dependencies
          </button>
        )}
        {lesson && (
          <button
            className="ws-button"
            onClick={() => openAssessment(lesson.id)}
          >
            Test my understanding
          </button>
        )}
        {lesson && (
          <button className="ws-button" onClick={() => openLesson(lesson.id)}>
            Study this concept
          </button>
        )}
        {flow && (
          <button className="ws-button" onClick={() => openFlow(flow.id)}>
            Follow related flow
          </button>
        )}
      </div>
      <h3>What remains unknown</h3>
      <p>
        Runtime ordering, production reliability and historical design intent
        are not established by an import relationship. Inspect implementation
        and tests before drawing conclusions.
      </p>
      <AIAssist
        ids={item.evidenceIds}
        question={`Explain ${node?.label ?? edge?.type}: responsibility, inputs/outputs where supported, trade-offs, failure scenarios, design patterns and interview questions. Separate inference from observed syntax.`}
      />
      {node && (
        <details className="scenario-panel">
          <summary>What if this component fails?</summary>
          <p>
            Hypothetical reasoning, not a measured simulation. Suggested changes
            stay separate from the observed graph.
          </p>
          <AIAssist
            action="scenario"
            ids={node.evidenceIds}
            question={`Hypothetical scenario: ${node.label} fails or its dependency becomes unavailable. Using only the evidence, identify affected boundaries, existing safeguards if any, unknowns, possible improvements and their trade-offs. Finish with a question to test understanding.`}
          />
        </details>
      )}
    </aside>
  );
}
export function GitHubSource({ path, line }: { path: string; line?: number }) {
  const bundle = useWorkspace((s) => s.bundle);
  const url = bundle ? sourceUrl(bundle, path, line) : undefined;
  return url ? (
    <a className="ws-text-link" href={url} target="_blank" rel="noreferrer">
      Open pinned source <ExternalLink size={13} />
    </a>
  ) : (
    <small>Local fixture source · not a live GitHub repository</small>
  );
}
