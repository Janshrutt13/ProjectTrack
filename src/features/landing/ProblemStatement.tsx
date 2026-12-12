import { useState } from "react";
const views = [
  [
    "src/App.tsx",
    "server/index.ts",
    "server/notes.service.ts",
    "server/worker.ts",
  ],
  [
    "Form submits a title",
    "Route checks the input",
    "Service writes and enqueues",
    "Worker reads the note",
  ],
];
export function ProblemStatement() {
  const [view, setView] = useState(1);
  return (
    <section id="problem" className="section container problem">
      <div>
        <h2>
          Generating code is easy. <span>Understanding it is hard.</span>
        </h2>
        <p>
          AI can generate a working feature before you know which files it
          touches. Follow a saved note through Field Notes to see where the data
          goes and what can fail.
        </p>
      </div>
      <div className="trace-sheet">
        <div role="group" aria-label="Compare views">
          {["Source files", "Request path"].map((label, i) => (
            <button
              key={label}
              aria-pressed={view === i}
              onClick={() => setView(i)}
            >
              {label}
            </button>
          ))}
        </div>
        <ol className={view ? "connected" : ""}>
          {views[view].map((v, i) => (
            <li key={i}>{v}</li>
          ))}
        </ol>
      </div>
    </section>
  );
}
