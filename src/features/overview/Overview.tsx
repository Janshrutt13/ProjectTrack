import { ArrowUpRight, GitBranch, FileCode2 } from "lucide-react";
import { useWorkspace } from "../../store/workspace";
import { EvidenceLinks, AIAssist } from "../../components/workspace/Common";
export default function Overview() {
  const { bundle, navigate, openCode, openLesson } = useWorkspace();
  if (!bundle) return null;
  return (
    <div className="ws-page overview-page">
      <span className="ws-label">EXPLORE / PROJECT BRIEFING</span>
      <h1>A map of what you've built.</h1>
      <p className="ws-intro">{bundle.overview}</p>
      <div className="brief-callout">
        <GitBranch size={25} />
        <div>
          <strong>Start with the relationships.</strong>
          <p>
            Explore the source boundaries and dependencies that connect this
            project.
          </p>
        </div>
        <button
          className="ws-button primary"
          onClick={() => navigate("architecture")}
        >
          Explore architecture <ArrowUpRight size={16} />
        </button>
      </div>
      <div className="overview-columns">
        <section>
          <h2>Technology, in context</h2>
          {[...new Set(bundle.techStack.map((t) => t.category))].map(
            (category) => (
              <div className="tech-group" key={category}>
                <span className="ws-label">{category}</span>
                {bundle.techStack
                  .filter((t) => t.category === category)
                  .map((t) => (
                    <details key={t.name}>
                      <summary>
                        <strong>{t.name}</strong>
                        <span>
                          {t.usage === "imported"
                            ? "Source import found"
                            : "Manifest only"}
                        </span>
                      </summary>
                      <p>{t.description}</p>
                      <EvidenceLinks ids={t.evidenceIds} />
                    </details>
                  ))}
              </div>
            ),
          )}
          {!bundle.techStack.length && (
            <p>
              No recognized dependencies were found in retained source and
              manifests.
            </p>
          )}
          <h2>Source-grounded interpretation</h2>
          <p>
            Component roles are inferred from syntax and naming. Solid graph
            edges are verified import declarations; they do not assert runtime
            calls.
          </p>
          <AIAssist
            ids={bundle.importantCode.slice(0, 4).flatMap((f) => f.evidenceIds)}
            question="Explain this project's purpose, users, capabilities and organization from the cited source. Do not just repeat comments or invent author intent. Identify important engineering decisions and distinguish inference from evidence."
          />
        </section>
        <section>
          <h2>Read these first</h2>
          {bundle.importantCode.slice(0, 5).map((f) => (
            <button
              key={f.id}
              className="important-file"
              onClick={() => openCode(f.id)}
            >
              <FileCode2 size={18} />
              <span>
                <strong>{f.path}</strong>
                <small>{f.reasons[0]}</small>
              </span>
              <ArrowUpRight size={15} />
            </button>
          ))}
          <div className="coverage-panel">
            <span className="ws-label">ANALYSIS COVERAGE</span>
            <dl>
              <div>
                <dt>Source files analyzed</dt>
                <dd>{bundle.coverageMetadata.analyzedFiles}</dd>
              </div>
              <div>
                <dt>Files skipped</dt>
                <dd>{bundle.coverageMetadata.skippedFiles}</dd>
              </div>
              <div>
                <dt>Languages</dt>
                <dd>
                  {bundle.coverageMetadata.languages.join(", ") ||
                    "Limited metadata"}
                </dd>
              </div>
              <div>
                <dt>Unresolved imports</dt>
                <dd>{bundle.coverageMetadata.unresolvedDependencies.length}</dd>
              </div>
            </dl>
            {bundle.coverageMetadata.limitations.map((l) => (
              <p key={l}>{l}</p>
            ))}
            {bundle.coverageMetadata.unresolvedDependencies.length > 0 && (
              <details>
                <summary>Unresolved dependencies</summary>
                <ul>
                  {bundle.coverageMetadata.unresolvedDependencies.map(
                    (u, i) => (
                      <li key={i}>{u}</li>
                    ),
                  )}
                </ul>
              </details>
            )}
          </div>
          {bundle.learningModules[0] && (
            <button
              className="lesson-start"
              onClick={() => openLesson(bundle.learningModules[0].id)}
            >
              <span className="ws-label">YOUR FIRST CHECKPOINT</span>
              <strong>{bundle.learningModules[0].title}</strong>
              <span>Open the learning path →</span>
            </button>
          )}
        </section>
      </div>
    </div>
  );
}
