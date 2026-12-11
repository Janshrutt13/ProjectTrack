import { FileCode2, Layers3, Route } from "lucide-react";
import { ScrollReveal } from "../../components/motion/Motion";
export function ProblemStatement() {
  return (
    <section id="problem" className="section container problem">
      <ScrollReveal>
        <span className="section-label">01 / THE PROBLEM</span>
        <h2>
          Writing code is easier.
          <br />
          <em>Understanding it isn't.</em>
        </h2>
        <p>
          AI can help you build an entire application in hours. But knowing how
          its components communicate, why a technology was chosen, and what
          holds it all together still takes real learning.
        </p>
        <p className="problem-closing">
          ProjectTrack is being built to close that gap.
        </p>
      </ScrollReveal>
      <ScrollReveal className="problem-visual">
        <div className="file-cloud">
          {[
            "app.tsx",
            "auth.ts",
            "routes/",
            "schema.ts",
            "utils/",
            "config.json",
          ].map((file, i) => (
            <span key={file} style={{ "--i": i } as React.CSSProperties}>
              <FileCode2 size={15} />
              {file}
            </span>
          ))}
        </div>
        <div className="order-line">
          <span /> LESS GUESSWORK. MORE CONTEXT. <span />
        </div>
        <div className="organized">
          <span>
            <Layers3 size={22} /> Structure
          </span>
          <span>
            <Route size={22} /> Relationships
          </span>
          <span>
            <span className="why-mark">?</span> Reasoning
          </span>
        </div>
        <p className="mono">THE SAME CODE. A DIFFERENT PERSPECTIVE.</p>
      </ScrollReveal>
    </section>
  );
}
