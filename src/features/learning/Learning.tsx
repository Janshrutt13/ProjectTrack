import { Check, Circle, ArrowRight } from "lucide-react";
import { useWorkspace } from "../../store/workspace";
import {
  AIAssist,
  Empty,
  EvidenceLinks,
} from "../../components/workspace/Common";
export default function Learning() {
  const { bundle, moduleId, openLesson, update, navigate } = useWorkspace();
  if (!bundle) return null;
  const lesson =
    bundle.learningModules.find((m) => m.id === moduleId) ??
    bundle.learningModules[0];
  if (!lesson)
    return (
      <Empty title="No grounded lessons available">
        A supported source module is needed to generate a learning path.
      </Empty>
    );
  const progress = bundle.learningProgress;
  const index = bundle.learningModules.indexOf(lesson);
  const component = bundle.architecture.nodes.find((n) =>
    lesson.nodeIds.includes(n.id),
  );
  const dependencies = bundle.architecture.edges
    .filter((e) => e.source === component?.id)
    .slice(0, 3);
  return (
    <div className="ws-page">
      <span className="ws-label">LEARN / YOUR LEARNING PATH</span>
      <h1>Turn familiarity into understanding.</h1>
      <div className="learning-settings">
        <label>
          Experience
          <select
            value={progress.difficulty}
            onChange={(e) =>
              update({
                learningProgress: {
                  ...progress,
                  difficulty: e.target.value as typeof progress.difficulty,
                },
              })
            }
          >
            <option>Beginner</option>
            <option>Intermediate</option>
            <option>Advanced</option>
          </select>
        </label>
        <label>
          Objective
          <select
            value={progress.objective}
            onChange={(e) =>
              update({
                learningProgress: { ...progress, objective: e.target.value },
              })
            }
          >
            {[
              "Understand my project",
              "Learn system design",
              "Prepare for technical interviews",
              "Study specific engineering concepts",
            ].map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </label>
        <span>
          Studied and demonstrated understanding are tracked separately.
        </span>
      </div>
      <div className="learning-layout">
        <nav aria-label="Learning checkpoints" className="learning-roadmap">
          {bundle.learningModules.map((m, i) => (
            <button
              key={m.id}
              className={m.id === lesson.id ? "active" : ""}
              onClick={() => openLesson(m.id)}
            >
              <span className="checkpoint">
                {progress.mastered.includes(m.id) ? (
                  <Check size={16} />
                ) : progress.studied.includes(m.id) ? (
                  <Circle size={12} />
                ) : (
                  i + 1
                )}
              </span>
              <span>
                <strong>{m.title}</strong>
                <small>
                  {progress.mastered.includes(m.id)
                    ? "Demonstrated understanding"
                    : bundle.assessmentHistory.some(
                          (a) =>
                            a.result === "needs revision" &&
                            bundle.assessmentQuestions.find(
                              (q) => q.id === a.questionId,
                            )?.moduleId === m.id,
                        )
                      ? "Needs revision"
                      : progress.studied.includes(m.id)
                        ? "Studied"
                        : "Not started"}
                </small>
              </span>
            </button>
          ))}
        </nav>
        <article className="lesson-paper">
          <span className="ws-label">
            CHECKPOINT {index + 1} / {bundle.learningModules.length}
          </span>
          <h2>{lesson.title}</h2>
          <p className="lesson-objective">{lesson.objective}</p>
          {lesson.prerequisites.length > 0 && (
            <div className="prerequisite">
              <span>Start with:</span>
              {lesson.prerequisites.map((id) => (
                <button key={id} onClick={() => openLesson(id)}>
                  {bundle.learningModules.find((m) => m.id === id)?.title}
                </button>
              ))}
            </div>
          )}
          <h3>The concept</h3>
          <p>{lesson.explanation}</p>
          <div className="concept-diagram">
            <span>{component?.label ?? lesson.concept}</span>
            {dependencies.map((edge) => (
              <span key={edge.id}>
                <ArrowRight size={18} aria-hidden="true" />{" "}
                {
                  bundle.architecture.nodes.find((n) => n.id === edge.target)
                    ?.label
                }{" "}
                <small>({edge.type.toLowerCase()})</small>
              </span>
            ))}
            {!dependencies.length && (
              <span>No resolved outgoing imports in this view.</span>
            )}
          </div>
          <p className="ws-note">
            Source dependency view for this lesson; arrows do not imply runtime
            ordering.
          </p>
          <h3>In your repository</h3>
          <p>{lesson.application}</p>
          <EvidenceLinks ids={lesson.evidenceIds} />
          <h3>The trade-off</h3>
          <p>{lesson.tradeoff}</p>
          <h3>A common misconception</h3>
          <p>{lesson.misconception}</p>
          <h3>Try this</h3>
          <p>
            Find the cited implementation. Identify one input and one observable
            result. What would happen if an imported dependency failed? Separate
            behavior you can point to in code from behavior you would need to
            test.
          </p>
          <div className="knowledge-check">
            <span className="ws-label">CHECK YOUR UNDERSTANDING</span>
            <p>{lesson.checkpoint}</p>
            <button
              className="ws-button"
              onClick={() => navigate("assessments")}
            >
              Answer the knowledge check
            </button>
          </div>
          <div className="ws-actions">
            <button
              className="ws-button primary"
              onClick={() =>
                update({
                  learningProgress: {
                    ...progress,
                    studied: [...new Set([...progress.studied, lesson.id])],
                  },
                })
              }
            >
              {progress.studied.includes(lesson.id)
                ? "Marked as studied"
                : "Mark as studied"}
            </button>
            {bundle.learningModules[index + 1] && (
              <button
                className="ws-button"
                onClick={() => openLesson(bundle.learningModules[index + 1].id)}
              >
                Next lesson <ArrowRight size={15} />
              </button>
            )}
          </div>
          <AIAssist
            action="learn"
            ids={lesson.evidenceIds}
            question={`Teach ${lesson.concept}. Objective: ${progress.objective}. Include a concrete source-grounded example, misconception, practical scenario, question and hint.`}
          />
          <h3>Further reading</h3>
          {lesson.resourceIds.map((id) => {
            const r = bundle.resources.find((r) => r.id === id);
            return r ? (
              <a
                className="resource-inline"
                key={id}
                href={r.url}
                rel="noreferrer"
                target="_blank"
              >
                {r.title} ↗
              </a>
            ) : null;
          })}
        </article>
      </div>
    </div>
  );
}
