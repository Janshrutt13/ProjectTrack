import { useState } from "react";
import { useWorkspace } from "../../store/workspace";
import {
  AIAssist,
  Empty,
  EvidenceLinks,
} from "../../components/workspace/Common";
export default function Assessments() {
  const { bundle, moduleId, update, openLesson } = useWorkspace();
  const [selected, setSelected] = useState(""),
    [answer, setAnswer] = useState(""),
    [feedback, setFeedback] = useState("");
  if (!bundle) return null;
  const questions = bundle.assessmentQuestions;
  const question =
    questions.find((q) => q.id === selected) ??
    questions.find((q) => q.moduleId === moduleId) ??
    questions[0];
  if (!question)
    return (
      <Empty title="No supported questions yet">
        Analyze a JavaScript or TypeScript repository with source evidence to
        generate questions.
      </Empty>
    );
  function record(result: string, message: string) {
    if (!bundle || !question) return;
    const attempts = [
      ...bundle.assessmentHistory,
      {
        questionId: question.id,
        answer,
        result,
        feedback: message,
        at: new Date().toISOString(),
      },
    ].slice(-1000);
    const checks = questions.filter(
      (q) => q.moduleId === question.moduleId && q.options.length > 0,
    );
    const demonstrated =
      checks.length > 0 &&
      checks.every(
        (q) =>
          [...attempts].reverse().find((a) => a.questionId === q.id)?.result ===
          "correct",
      );
    update({
      assessmentHistory: attempts,
      learningProgress: {
        ...bundle.learningProgress,
        mastered: demonstrated
          ? [
              ...new Set([
                ...bundle.learningProgress.mastered,
                question.moduleId,
              ]),
            ]
          : bundle.learningProgress.mastered.filter(
              (id) => id !== question.moduleId,
            ),
      },
    });
    setFeedback(message);
  }
  return (
    <div className="ws-page">
      <span className="ws-label">LEARN / ASSESSMENTS</span>
      <h1>Show what you understand.</h1>
      <p className="ws-intro">
        {bundle.fixture
          ? "Objective questions are checked locally. Written answers use a reference answer and rubric for self-review; no live grading."
          : "Objective questions are checked locally. Written reasoning uses an explicit rubric and requires the configured AI provider."}
      </p>
      <div className="assessment-layout">
        <aside className="question-list">
          {questions.map((q, i) => (
            <button
              key={q.id}
              className={q.id === question.id ? "active" : ""}
              onClick={() => {
                setSelected(q.id);
                setAnswer("");
                setFeedback("");
              }}
            >
              <span>{String(i + 1).padStart(2, "0")}</span>
              <span>
                {q.prompt}
                <small>
                  {q.kind} ·{" "}
                  {
                    bundle.assessmentHistory.filter(
                      (a) => a.questionId === q.id,
                    ).length
                  }{" "}
                  attempts
                </small>
              </span>
            </button>
          ))}
        </aside>
        <article className="lesson-paper">
          <span className="ws-label">
            {question.kind} / REPOSITORY KNOWLEDGE
          </span>
          <h2>{question.prompt}</h2>
          {question.options.length ? (
            <fieldset>
              <legend className="sr-only">Choose an answer</legend>
              {question.options.map((option, i) => (
                <label className="answer-option" key={option}>
                  <input
                    type="radio"
                    name="answer"
                    value={i}
                    checked={answer === String(i)}
                    onChange={(e) => setAnswer(e.target.value)}
                  />
                  {option}
                </label>
              ))}
            </fieldset>
          ) : (
            <label className="answer-label">
              Your reasoning
              <textarea
                value={answer}
                maxLength={6000}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Use a symbol, import or source reference to support your explanation…"
              />
            </label>
          )}
          <details className="rubric">
            <summary>Evaluation criteria / hint</summary>
            {question.rubric.map((r) => (
              <p key={r}>{r}</p>
            ))}
          </details>
          {question.options.length ? (
            <button
              className="ws-button primary"
              disabled={answer === ""}
              onClick={() =>
                record(
                  Number(answer) === question.correctIndex
                    ? "correct"
                    : "needs revision",
                  `${Number(answer) === question.correctIndex ? "Correct." : "Needs revision."} ${question.explanation}`,
                )
              }
            >
              Check answer
            </button>
          ) : bundle.fixture ? (
            <button
              className="ws-button primary"
              disabled={!answer.trim()}
              onClick={() =>
                record(
                  "self-review",
                  `Reference answer (not graded): ${question.explanation}\nRubric: ${question.rubric.join("; ")}`,
                )
              }
            >
              Save and show reference answer
            </button>
          ) : (
            answer.trim() && (
              <AIAssist
                action="evaluate"
                ids={question.evidenceIds}
                question={`${question.prompt}\nRubric: ${question.rubric.join("; ")}`}
                answer={answer}
                onResult={(text, _followUp, result) =>
                  record(
                    result.verdict === "correct"
                      ? "correct"
                      : result.verdict === "not_evaluated"
                        ? "AI feedback"
                        : "needs revision",
                    text,
                  )
                }
              />
            )
          )}
          <div aria-live="polite">
            {feedback && (
              <div className="assessment-feedback">
                <h3>Feedback</h3>
                <p>{feedback}</p>
                <EvidenceLinks ids={question.evidenceIds} />
                <button
                  className="ws-button"
                  onClick={() => openLesson(question.moduleId)}
                >
                  Review the lesson
                </button>
                <button
                  className="ws-button"
                  onClick={() => {
                    setAnswer("");
                    setFeedback("");
                  }}
                >
                  Try again
                </button>
              </div>
            )}
          </div>
        </article>
      </div>
    </div>
  );
}
