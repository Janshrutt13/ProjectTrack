import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { useWorkspace } from "../../store/workspace";
export default function Resources() {
  const bundle = useWorkspace((s) => s.bundle);
  const [query, setQuery] = useState("");
  if (!bundle) return null;
  return (
    <div className="ws-page">
      <span className="ws-label">LEARN / FURTHER READING</span>
      <h1>Go to the source.</h1>
      <p className="ws-intro">
        A curated registry of official documentation relevant to the detected
        dependencies. Links are selected deterministically; AI does not generate
        resource URLs.
      </p>
      <input
        className="resource-search"
        aria-label="Filter resources"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Filter by technology or topic…"
      />
      <div className="resource-library">
        {bundle.resources
          .filter((r) =>
            `${r.title} ${r.technology} ${r.relevance}`
              .toLowerCase()
              .includes(query.toLowerCase()),
          )
          .map((r) => (
            <a key={r.id} href={r.url} target="_blank" rel="noreferrer">
              <div>
                <span className="ws-label">
                  {r.technology} / {r.difficulty}
                </span>
                <h2>{r.title}</h2>
                <p>{r.relevance}</p>
              </div>
              <ExternalLink size={19} />
            </a>
          ))}
      </div>
    </div>
  );
}
