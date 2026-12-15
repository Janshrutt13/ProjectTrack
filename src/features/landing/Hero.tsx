import { useState } from "react";
import { RepositoryInput } from "../repository/RepositoryInput";
import { ExplodedSystemIllustration } from "../../components/illustrations/SystemPlates";

const layers = [
  {
    name: "Interface",
    file: "src/App.tsx",
    note: "The form sends the note title to the API client.",
  },
  {
    name: "Logic",
    file: "server/index.ts",
    note: "The route checks the title before calling saveNote.",
  },
  {
    name: "Services",
    file: "server/notes.service.ts",
    note: "The service saves the note, then queues its ID.",
  },
  {
    name: "Storage",
    file: "server/storage.ts",
    note: "The service and worker share a Prisma client.",
  },
];

export function Hero() {
  const [active, setActive] = useState(0);
  return (
    <section id="top" className="cover">
      <div className="container cover-grid">
        <div className="cover-copy">
          <h1>
            <span>
              <b>You built it.</b>
            </span>{" "}
            <span>
              <b>Now understand it.</b>
            </span>
          </h1>
          <p>
            Turn a GitHub repository into an interactive architecture map.
            Follow each connection to the code and practice explaining how it
            works.
          </p>
          <RepositoryInput />
        </div>
        <figure className="cutaway">
          <div
            className="layer-map"
            role="group"
            aria-label="Explore the Field Notes example"
          >
            <ExplodedSystemIllustration active={active} />
            {layers.map(({ name }, i) => (
              <button
                key={name}
                style={{ top: ((i * 111 + 87) / 606) * 100 + "%" }}
                aria-pressed={active === i}
                onClick={() => setActive(i)}
              >
                {name}
              </button>
            ))}
          </div>
          <figcaption aria-live="polite">
            <code>{layers[active].file}</code>
            <p>{layers[active].note}</p>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
