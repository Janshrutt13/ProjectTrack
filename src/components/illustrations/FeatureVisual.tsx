import { FileCode2, GitBranch, Check, Download, BookOpen } from "lucide-react";
import { AnimatedVisual } from "../motion/Motion";
export function FeatureVisual({
  type,
}: {
  type: "code" | "flow" | "learn" | "interview" | "download";
}) {
  return (
    <AnimatedVisual className={`feature-visual visual-${type}`}>
      {type === "code" ? (
        <div className="code-sheet">
          <span className="mono">
            <FileCode2 size={13} /> src / middleware / auth.ts
          </span>
          <code>
            <span>01&nbsp; async function authenticate(req) {"{"}</span>
            <span className="code-highlight">
              02&nbsp;&nbsp; const token = getToken(req);
            </span>
            <span className="code-highlight">
              03&nbsp;&nbsp; return verify(token);
            </span>
            <span>04&nbsp; {"}"}</span>
          </code>
          <div className="code-explanation">
            <span>↳</span> Small function. Important boundary.
          </div>
        </div>
      ) : type === "flow" ? (
        <div className="flow-sequence">
          {["Request", "API", "Database"].map((text, i) => (
            <div key={text}>
              <span className="flow-node">
                {i === 0 ? "↗" : i === 1 ? "{}" : "▤"}
              </span>
              <small>{text}</small>
              {i < 2 && <span className="flow-connector" />}
            </div>
          ))}
        </div>
      ) : type === "learn" ? (
        <div className="learning-path">
          {[
            "Understand the concept",
            "Find it in your code",
            "Connect the bigger picture",
          ].map((text, i) => (
            <div key={text}>
              <span>{i === 0 ? <Check size={13} /> : i + 1}</span>
              {text}
            </div>
          ))}
        </div>
      ) : type === "interview" ? (
        <div className="interview-paper">
          <span className="mono">A QUESTION WORTH ASKING</span>
          <p>
            “Why did you put authentication
            <br />
            in the middleware layer?”
          </p>
          <div>
            <GitBranch size={14} /> Your project. Your decisions.
          </div>
        </div>
      ) : (
        <div className="download-visual">
          <div>
            <BookOpen size={29} />
            <span className="mono">YOUR FIELD NOTES</span>
            <i />
            <i />
            <i />
          </div>
          <Download size={22} />
        </div>
      )}
    </AnimatedVisual>
  );
}
