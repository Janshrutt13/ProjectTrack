import { useEffect, useState } from "react";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  ArrowRight,
} from "lucide-react";
import { useReducedMotion } from "framer-motion";
import { useWorkspace } from "../../store/workspace";
import { Empty, EvidenceLinks } from "../../components/workspace/Common";
export default function SystemFlows() {
  const { bundle, flowId, openFlow, selectNode } = useWorkspace();
  const flow =
    bundle?.systemFlows.find((f) => f.id === flowId) ?? bundle?.systemFlows[0];
  const [step, setStep] = useState(0),
    [playing, setPlaying] = useState(false),
    [speed, setSpeed] = useState(1);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (!playing || !flow) return;
    const timer = setTimeout(() => {
      if (step >= flow.steps.length - 1) {
        setPlaying(false);
        return;
      }
      setStep(step + 1);
    }, 2400 / speed);
    return () => clearTimeout(timer);
  }, [playing, flow, speed, step]);
  const current = flow?.steps[Math.min(step, flow.steps.length - 1)];
  if (!flow || !current)
    return (
      <Empty title="No supported flows found">
        No resolvable multi-component dependency walkthrough was found. Source
        inspection is still available; ProjectTrack will not invent a runtime
        flow.
      </Empty>
    );
  return (
    <div className="ws-page">
      <span className="ws-label">EXPLORE / SYSTEM FLOWS</span>
      <h1>Follow the connections.</h1>
      <p className="ws-intro">{flow.description}</p>
      <div className="ws-actions">
        <select
          aria-label="Choose system flow"
          value={flow.id}
          onChange={(e) => {
            openFlow(e.target.value);
            setStep(0);
            setPlaying(false);
          }}
        >
          {bundle?.systemFlows.map((f) => (
            <option key={f.id} value={f.id}>
              {f.title}
            </option>
          ))}
        </select>
        <span className="evidence-tag inferred">
          Inferred · not a runtime trace
        </span>
      </div>
      <div className={`flow-stage ${reduce ? "reduced-motion" : ""}`}>
        <div className="flow-track">
          {flow.steps.map((s, i) => (
            <div key={`${s.nodeId}-${i}`} className="flow-track-item">
              <button
                onClick={() => {
                  setStep(i);
                  setPlaying(false);
                }}
                className={step === i ? "active" : ""}
              >
                <span className="ws-label">STEP {i + 1}</span>
                <strong>{s.title}</strong>
              </button>
              {i < flow.steps.length - 1 && (
                <span
                  className={`flow-track-edge ${step === i && playing ? "playing" : ""}`}
                >
                  <ArrowRight size={25} />
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="playback-controls">
        <button
          className="ws-icon"
          aria-label="Restart flow"
          onClick={() => {
            setStep(0);
            setPlaying(false);
          }}
        >
          <RotateCcw size={18} />
        </button>
        <button
          className="ws-icon"
          aria-label="Previous step"
          disabled={step === 0}
          onClick={() => {
            setStep((s) => s - 1);
            setPlaying(false);
          }}
        >
          <SkipBack size={18} />
        </button>
        <button
          className="ws-button primary"
          onClick={() => {
            if (step === flow.steps.length - 1) setStep(0);
            setPlaying(!playing);
          }}
        >
          {playing ? <Pause size={16} /> : <Play size={16} />}{" "}
          {playing ? "Pause" : "Play"}
        </button>
        <button
          className="ws-icon"
          aria-label="Next step"
          disabled={step === flow.steps.length - 1}
          onClick={() => {
            setStep((s) => s + 1);
            setPlaying(false);
          }}
        >
          <SkipForward size={18} />
        </button>
        <input
          aria-label="Flow timeline"
          type="range"
          min={0}
          max={flow.steps.length - 1}
          value={step}
          onChange={(e) => {
            setStep(Number(e.target.value));
            setPlaying(false);
          }}
        />
        <select
          aria-label="Playback speed"
          value={speed}
          onChange={(e) => setSpeed(Number(e.target.value))}
        >
          <option value={0.5}>0.5×</option>
          <option value={1}>1×</option>
          <option value={2}>2×</option>
        </select>
      </div>
      <article className="lesson-paper" aria-live="polite">
        <span className="ws-label">
          STEP {step + 1} / {flow.steps.length}
        </span>
        <h2>{current.title}</h2>
        <p>{current.explanation}</p>
        <h3>What the evidence establishes</h3>
        <p>
          {flow.id.startsWith("ai-")
            ? "This sequence is an AI interpretation of the cited implementation, not a captured runtime trace. Verify ordering and failure behavior against the source."
            : "A source-level dependency links these components. Inputs, outputs, persistence, error handling and invocation order are not proven by the import graph."}
        </p>
        <EvidenceLinks ids={current.evidenceIds} />
        <button
          className="ws-button"
          onClick={() => selectNode(current.nodeId)}
        >
          Inspect this component
        </button>
      </article>
    </div>
  );
}
