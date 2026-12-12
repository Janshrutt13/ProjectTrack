import { useState } from "react";
import { RepositoryInput } from "../repository/RepositoryInput";
import { ExplodedSystemIllustration } from "../../components/illustrations/SystemPlates";
const layers = ["Interface", "Logic", "Services", "Storage"];
const notes = [
  "Collects input and displays the result.",
  "Checks the request and applies application rules.",
  "Coordinates writes and background jobs.",
  "Keeps the records that other layers read.",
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
            </span>
            <span>
              <b>Now</b>
            </span>
            <span>
              <b>understand it.</b>
            </span>
          </h1>
          <p>
            Discover the architecture, decisions and engineering principles
            behind your code. Turn your GitHub repository into an interactive
            learning experience.
          </p>
          <RepositoryInput />
        </div>
        <figure className="cutaway">
          <span className="outline-fig" aria-hidden="true">
            01
          </span>
          <ExplodedSystemIllustration layers={layers} active={active} />
          <figcaption>
            <span>Fig. 01 / Software layers</span>
            <div>
              {layers.map((name, i) => (
                <button
                  key={name}
                  aria-pressed={active === i}
                  onClick={() => setActive(i)}
                >
                  {name}
                </button>
              ))}
            </div>
            <p aria-live="polite">{notes[active]}</p>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
