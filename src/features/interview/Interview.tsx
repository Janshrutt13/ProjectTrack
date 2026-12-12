import { useState } from "react";
import { useWorkspace } from "../../store/workspace";
import {
  AIAssist,
  Empty,
  EvidenceLinks,
} from "../../components/workspace/Common";
import { download, interviewReport } from "../analysis/exports";
export default function Interview() {
  const { bundle, update, openLesson } = useWorkspace();
  const [started, setStarted] = useState(false),
    [ended, setEnded] = useState(false),
    [sessionStart, setSessionStart] = useState(0),
    [mode, setMode] = useState("Project walkthrough"),
    [length, setLength] = useState(3),
    [index, setIndex] = useState(0),
    [questionIndex, setQuestionIndex] = useState(0),
    [answer, setAnswer] = useState(""),
    [hint, setHint] = useState(false),
    [submitted, setSubmitted] = useState(false),
    [followup, setFollowup] = useState(""),
    [promptOverride, setPromptOverride] = useState(""),
    [feedback, setFeedback] = useState(""),
    [presentation, setPresentation] = useState("2 minutes"),
    [presentationAnswer, setPresentationAnswer] = useState("");
  if (!bundle || !bundle.interviewQuestions.length)
    return (
      <Empty title="Interview context unavailable">
        Supported implementation evidence is required for project-specific
        interview questions.
      </Empty>
    );
  const focusTypes: Record<string, string[]> = {
    "Frontend architecture": ["frontend", "client"],
    "Backend engineering": [
      "api route",
      "service",
      "controller",
      "worker",
      "middleware",
    ],
    "Database design": ["database"],
  };
  const focused = bundle.interviewQuestions.filter(
    (q) =>
      !focusTypes[mode] ||
      bundle.learningModules
        .find((m) => m.id === q.moduleId)
        ?.nodeIds.some((id) =>
          bundle.architecture.nodes.some(
            (n) => n.id === id && focusTypes[mode].includes(n.type),
          ),
        ),
  );
  const questions = focused.length ? focused : bundle.interviewQuestions;
  const question = questions[questionIndex % questions.length];
  const focusPrompt =
    mode === "Technology choices"
      ? `${question.prompt} Explain the role of the imported technologies and one plausible alternative; distinguish evidence from inferred rationale.`
      : mode === "Architecture trade-offs"
        ? `${question.prompt} Discuss coupling, a failure scenario and an alternative boundary. Label hypothetical changes.`
        : question.prompt;
  const prompt = promptOverride || focusPrompt;
  const modes = [
    "Project walkthrough",
    "Technology choices",
    "Architecture trade-offs",
    ...(bundle.architecture.nodes.some((n) => n.type === "frontend")
      ? ["Frontend architecture"]
      : []),
    ...(bundle.architecture.nodes.some((n) => n.type === "api route")
      ? ["Backend engineering"]
      : []),
    ...(bundle.architecture.nodes.some((n) => n.type === "database")
      ? ["Database design"]
      : []),
  ];
  function save(text: string) {
    if (!bundle) return;
    update({
      interviewHistory: [
        ...bundle.interviewHistory.slice(-999),
        {
          question: prompt,
          answer,
          feedback: text,
          evidenceIds: question.evidenceIds,
          at: new Date().toISOString(),
        },
      ],
    });
    setSubmitted(true);
    setFeedback(text);
  }
  function next() {
    if (index + 1 >= length) {
      setEnded(true);
      return;
    }
    setIndex((i) => i + 1);
    if (!followup) setQuestionIndex((i) => i + 1);
    setPromptOverride(followup);
    setAnswer("");
    setSubmitted(false);
    setHint(false);
    setFollowup("");
    setFeedback("");
  }
  return (
    <div className="ws-page interview-page">
      <span className="ws-label">LEARN / THE INTERVIEW ROOM</span>
      <h1>Explain the decisions. Own the details.</h1>
      {!started ? (
        <div className="interview-setup">
          <p>
            Practice against your source, with optional grounded AI feedback.
            Without Gemini, your answers are saved for self-review and questions
            follow the repository-specific sequence.
          </p>
          <label>
            Focus
            <select value={mode} onChange={(e) => setMode(e.target.value)}>
              {modes.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
          <label>
            Questions
            <select
              value={length}
              onChange={(e) => setLength(Number(e.target.value))}
            >
              <option value={3}>3 questions</option>
              <option value={5}>5 questions</option>
              <option value={10}>10 questions</option>
            </select>
          </label>
          <label>
            Difficulty
            <select
              value={bundle.learningProgress.difficulty}
              onChange={(e) =>
                update({
                  learningProgress: {
                    ...bundle.learningProgress,
                    difficulty: e.target
                      .value as typeof bundle.learningProgress.difficulty,
                  },
                })
              }
            >
              <option>Beginner</option>
              <option>Intermediate</option>
              <option>Advanced</option>
            </select>
          </label>
          <button
            className="ws-button primary"
            onClick={() => {
              setSessionStart(bundle.interviewHistory.length);
              setStarted(true);
            }}
          >
            Start practice
          </button>
          <details>
            <summary>Practice a project presentation</summary>
            <select
              aria-label="Presentation length"
              value={presentation}
              onChange={(e) => setPresentation(e.target.value)}
            >
              {[
                "30 seconds",
                "2 minutes",
                "5 minutes",
                "Detailed technical walkthrough",
              ].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
            <p>
              For your {presentation} presentation: problem → solution →
              architecture → technology decisions → challenges → trade-offs. Use
              actual source examples and flag what you have not verified.
            </p>
            <label className="answer-label">
              Your presentation
              <textarea
                value={presentationAnswer}
                maxLength={6000}
                onChange={(e) => setPresentationAnswer(e.target.value)}
                placeholder="Write your spoken walkthrough here…"
              />
            </label>
            {presentationAnswer.trim() && (
              <AIAssist
                action="evaluate"
                ids={bundle.importantCode
                  .slice(0, 3)
                  .flatMap((f) => f.evidenceIds)
                  .slice(0, 6)}
                question={`Evaluate this ${presentation} project presentation for source accuracy, problem and solution, architecture, technology choices, trade-offs and clarity. Identify strengths and concrete revisions.`}
                answer={presentationAnswer}
              />
            )}
          </details>
        </div>
      ) : ended ? (
        <div className="lesson-paper">
          <span className="ws-label">SESSION REPORT</span>
          <h2>Keep the questions. Build on the gaps.</h2>
          <p>
            {bundle.interviewHistory.slice(sessionStart).length} saved responses
            in this session; {bundle.interviewHistory.length} across your local
            practice history. Self-reviewed answers are not automatically graded
            or treated as mastery.
          </p>
          {bundle.interviewHistory.slice(sessionStart).map((turn, i) => (
            <details key={`${turn.at}-${i}`}>
              <summary>{turn.question}</summary>
              <h3>Your answer</h3>
              <p>{turn.answer}</p>
              <h3>Feedback and revision notes</h3>
              <p>{turn.feedback}</p>
              <EvidenceLinks ids={turn.evidenceIds} />
            </details>
          ))}
          <h3>Build your next revision session</h3>
          <p>
            Review the source boundaries discussed in this session, apply the
            feedback above, then answer again with a concrete source example and
            a failure case. These suggestions are based on topics practiced, not
            an automatic mastery score.
          </p>
          <div className="ws-actions">
            {bundle.learningModules
              .filter((m) =>
                bundle.interviewHistory
                  .slice(sessionStart)
                  .some((t) =>
                    t.evidenceIds.some((id) => m.evidenceIds.includes(id)),
                  ),
              )
              .slice(0, 4)
              .map((m) => (
                <button
                  className="ws-button"
                  key={m.id}
                  onClick={() => openLesson(m.id)}
                >
                  Revise: {m.title}
                </button>
              ))}
          </div>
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
            Export interview report
          </button>
          <button
            className="ws-button"
            onClick={() => {
              setStarted(false);
              setEnded(false);
              setIndex(0);
              setQuestionIndex(0);
              setAnswer("");
              setPromptOverride("");
              setSubmitted(false);
              setFollowup("");
              setFeedback("");
              setHint(false);
            }}
          >
            Start another session
          </button>
        </div>
      ) : (
        <div className="interview-layout">
          <article className="lesson-paper">
            <div className="interview-meta">
              <span>{mode}</span>
              <span>
                {bundle.learningProgress.difficulty} · {index + 1} / {length}
              </span>
            </div>
            <h2>{prompt}</h2>
            <label className="answer-label">
              Your answer
              <textarea
                value={answer}
                maxLength={6000}
                onChange={(e) => setAnswer(e.target.value)}
                disabled={submitted}
                placeholder="Explain what the code establishes, then discuss the trade-offs…"
              />
            </label>
            <div className="ws-actions">
              <button
                className="ws-button primary"
                disabled={!answer.trim() || submitted}
                onClick={() =>
                  save(
                    bundle.fixture
                      ? `Demo reference answer (not graded): ${question.explanation}\nCompare your answer against the rubric and source. Adaptive AI feedback is unavailable in the demo.`
                      : "Saved for self-review; no AI evaluation performed. Compare your response against the explicit rubric and source. Request AI feedback to identify specific strengths and omissions.",
                  )
                }
              >
                Submit for self-review
              </button>
              <button className="ws-button" onClick={() => setHint(!hint)}>
                {hint ? "Hide hint" : "Request hint"}
              </button>
              <button className="ws-button" onClick={next}>
                {submitted ? "Next question" : "Skip question"}
              </button>
              <button className="ws-button" onClick={() => setEnded(true)}>
                End session
              </button>
            </div>
            {hint && <p className="hint">{question.explanation}</p>}
            {submitted && (
              <>
                <p className="assessment-feedback">{feedback}</p>
                <AIAssist
                  action="interview"
                  ids={question.evidenceIds}
                  question={`${mode}: ${prompt}. Evaluate with this rubric: ${question.rubric.join(", ")}. Return a follow-up tailored to the answer and the source. Identify strengths, gaps, misconceptions and revision priorities.`}
                  answer={answer}
                  history={bundle.interviewHistory
                    .slice(-3)
                    .map((t) => `${t.question}\n${t.answer}`)}
                  onResult={(text, nextQuestion) => {
                    setFeedback(text);
                    setFollowup(nextQuestion);
                    update({
                      interviewHistory: bundle.interviewHistory.map((t, i) =>
                        i === bundle.interviewHistory.length - 1
                          ? { ...t, feedback: text }
                          : t,
                      ),
                    });
                  }}
                />
                {followup && (
                  <p className="ws-note">
                    An adaptive follow-up is ready for the next question.
                  </p>
                )}
              </>
            )}
          </article>
          <aside className="interview-evidence">
            <span className="ws-label">WHAT A STRONG ANSWER COVERS</span>
            {question.rubric.map((r) => (
              <p key={r}>{r}</p>
            ))}
            <h3>Ground it in the source</h3>
            <EvidenceLinks ids={question.evidenceIds} />
            {submitted && (
              <button
                className="ws-button"
                onClick={() => openLesson(question.moduleId)}
              >
                Revise the related lesson
              </button>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
