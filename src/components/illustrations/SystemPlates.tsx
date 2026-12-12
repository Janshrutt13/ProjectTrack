import type { CSSProperties } from "react";

function Detail({ index }: { index: number }) {
  return (
    <g
      transform="matrix(1 -.45 1 .45 100 130)"
      stroke="#590907"
      strokeWidth="2.3"
      fill="none"
    >
      {index === 0 ? (
        <>
          <rect width="174" height="137" rx="5" fill="#f4f0e8" />
          <path d="M0 24H174M44 24V137M10 42H33M10 55H27M10 68H34M56 38H158V76H56ZM56 88H101V123H56ZM111 88H158V123H111Z" />
          <path fill="#a5a79b" d="M62 70l29-23 18 14 18-14 25 23Z" />
          {[12, 23, 34].map((x) => (
            <circle key={x} cx={x} cy="12" r="3" fill="#590907" />
          ))}
        </>
      ) : index === 1 ? (
        <>
          <path d="M12 15h65v33H12zM112 15h54v33h-54zM48 99h81v33H48zM44 48v23h95V48M89 71v28" />
          <path strokeWidth="5" d="M24 32h39m61 0h30m-92 83h52" />
        </>
      ) : index === 2 ? (
        <>
          {[0, 62, 124].map((x) => (
            <g key={x} transform={"translate(" + x + " 15)"}>
              <rect width="44" height="85" fill="#f4f0e8" />
              <path d="M8 14h28M8 24h17M8 34h21M22 85v22" />
              <circle cx="22" cy="65" r="6" />
            </g>
          ))}
          <path d="M22 122h124" />
        </>
      ) : (
        <>
          {[0, 1, 2].map((i) => (
            <path
              key={i}
              transform={"translate(0 " + i * 29 + ")"}
              d="M0 6h174v22H0zM12 17h6m8 0h6m18 0h105"
            />
          ))}
        </>
      )}
    </g>
  );
}
export function ExplodedSystemIllustration({
  active,
  layers,
}: {
  active: number;
  layers: readonly string[];
}) {
  return (
    <svg
      className="assembly"
      viewBox="0 0 620 606"
      role="img"
      aria-label="Four conceptual software layers, from the interface through logic and services to storage"
    >
      <g
        className="guides"
        stroke="currentColor"
        strokeDasharray="4 6"
        opacity=".75"
      >
        <path d="M60 93v391M263 4v382M466 94v390M263 204v389" />
      </g>
      {[3, 2, 1, 0].map((i) => (
        <g key={i} transform={"translate(0 " + i * 111 + ")"}>
          <g
            className="sheet"
            style={{ "--shift": (1.5 - i) * 95 + "px" } as CSSProperties}
          >
            <g stroke="#590907" strokeWidth="1.7" strokeLinejoin="round">
              <path d="M60 127v15l203 92 203-92v-15L263 218Z" fill="#a5a79b" />
              <path d="M263 218v16l203-92v-15Z" fill="#792c28" />
              <path
                d="M60 127 263 35 466 127 263 218Z"
                fill={active === i ? "#f4f0e8" : i % 2 ? "#a5a79b" : "#e8d2b5"}
              />
              <path
                d="M76 127 263 43 450 127 263 210Z"
                strokeWidth=".9"
                strokeDasharray="3 4"
                fill="none"
              />
              <Detail index={i} />
            </g>
            <g className="guides" fill="currentColor">
              <path
                d="M431 127h44l21-21h104"
                stroke="currentColor"
                fill="none"
              />
              <circle cx="431" cy="127" r="4" />
              <text x="497" y="95" fontSize="16">
                {layers[i]}
              </text>
            </g>
          </g>
        </g>
      ))}
    </svg>
  );
}
export function RepositoryFileStack() {
  return (
    <svg viewBox="0 0 320 150" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <g
          key={i}
          transform={"translate(" + (55 + i * 42) + " " + (35 - i * 12) + ")"}
          stroke="currentColor"
          fill="var(--wine)"
          strokeWidth="1.5"
        >
          <path d="M0 0h82l24 23v87H0ZM82 0v23h24" />
          <path d="M15 37h70M15 50h50M15 63h63M15 76h44" />
        </g>
      ))}
    </svg>
  );
}
export function ArchitectureConnectionDiagram() {
  return (
    <svg
      viewBox="0 0 360 158"
      role="img"
      aria-label="A save service calls storage and a queue"
    >
      <g stroke="currentColor" fill="none" strokeWidth="1.5">
        <path d="M130 79h46V34h64M176 79v45h64" />
        <circle cx="176" cy="79" r="4" fill="currentColor" />
        <rect x="10" y="54" width="120" height="50" />
        <rect x="240" y="10" width="110" height="48" />
        <rect x="240" y="100" width="110" height="48" />
      </g>
      <g fill="currentColor" fontSize="14" textAnchor="middle">
        <text x="70" y="84">
          saveNote()
        </text>
        <text x="295" y="39">
          Prisma
        </text>
        <text x="295" y="129">
          BullMQ
        </text>
      </g>
    </svg>
  );
}
export function LearningConceptIllustration() {
  return (
    <svg
      viewBox="0 0 320 150"
      role="img"
      aria-label="A job passes from a producer through a queue to a worker"
    >
      <g fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M12 75h88m-10-8 10 8-10 8M220 75h88m-10-8 10 8-10 8M108 46h103M108 104h103" />
        {[115, 147, 179].map((x) => (
          <rect x={x} y="60" key={x} width="25" height="30" />
        ))}
      </g>
      <g fill="currentColor" fontSize="13">
        <text x="12" y="60">
          Producer
        </text>
        <text x="250" y="60">
          Worker
        </text>
        <text x="140" y="128">
          Queue
        </text>
      </g>
    </svg>
  );
}
export function RequestLifecycleIllustration() {
  return (
    <ol className="lifecycle">
      {[
        "Submit form",
        "POST /api/notes",
        "Save note",
        "Queue job",
        "Return 201",
      ].map((v) => (
        <li key={v}>{v}</li>
      ))}
    </ol>
  );
}
export function SourceCodeAnnotation() {
  return (
    <figure className="source-note">
      <figcaption>server/notes.service.ts</figcaption>
      <pre>
        <code>
          const note = await prisma.note.create({"{\n  data: { title }\n});\n"}
          <mark>
            await indexQueue.add('index-note',{"\n  { noteId: note.id });"}
          </mark>
          {"\nreturn note;"}
        </code>
      </pre>
      <p>↳ The job carries the ID. The worker reads the title from storage.</p>
    </figure>
  );
}
