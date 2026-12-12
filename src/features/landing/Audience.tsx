const readers = [
  [
    "AI-assisted developers",
    "Review generated code and trace what happens after a function returns.",
  ],
  [
    "Engineering students",
    "Connect a concept from class to an implementation in your project.",
  ],
  [
    "Interview candidates",
    "Rehearse the trade-offs behind a design you can show in source.",
  ],
  [
    "Developers joining a project",
    "Find the entry points and follow dependencies through an unfamiliar codebase.",
  ],
];
export function Audience() {
  return (
    <section className="section container audience">
      <h2>
        Who’s reading
        <br />
        the code?
      </h2>
      <div>
        {readers.map(([title, body]) => (
          <article className="audience-item" key={title}>
            <div>
              <h3>{title}</h3>
              <p>{body}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
