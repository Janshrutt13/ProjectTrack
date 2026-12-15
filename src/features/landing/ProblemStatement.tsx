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
          What happens <span>when you hit save?</span>
        </h2>
        <p>
          Switch between the files in Field Notes and the steps they perform. A
          single form submission crosses the API, database and job queue.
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
