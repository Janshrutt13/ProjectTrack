import { useId } from "react";
import { AnimatedVisual } from "../motion/Motion";
export function ArchitectureIllustration({
  compact = false,
  stage = 1,
}: {
  compact?: boolean;
  stage?: number;
}) {
  const gridId = useId();
  return (
    <AnimatedVisual
      className={`architecture-visual ${compact ? "compact" : ""} stage-${stage}`}
    >
      <svg
        viewBox="0 0 600 430"
        fill="none"
        role="img"
        aria-label="Conceptual illustration: source files connect through an understanding layer to architecture and learning material"
      >
        <defs>
          <pattern
            id={gridId}
            width="24"
            height="24"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="1" cy="1" r=".7" fill="currentColor" opacity=".15" />
          </pattern>
        </defs>
        <rect width="600" height="430" fill={`url(#${gridId})`} />
        <g className="diagram-lines" stroke="currentColor" strokeOpacity=".35">
          <path d="M100 153H190Q208 153 208 172V205H267M100 249H208V205M330 205H385V110H466M385 205H488M385 205V306H466" />
          <path
            d="M300 80V130M300 277V363"
            strokeDasharray="3 6"
            opacity=".5"
          />
          <path
            d="M230 135 300 95 370 135V275L300 315 230 275Z"
            strokeDasharray="3 6"
            opacity=".4"
          />
        </g>
        <g className="flow-packets" fill="var(--accent)">
          <circle r="3" className="data-packet packet-source" />
          <circle r="3" className="data-packet packet-architecture" />
          <circle r="3" className="data-packet packet-knowledge" />
        </g>
        <g className="source-doc" transform="translate(51 107)">
          <rect
            x="-8"
            y="-8"
            width="84"
            height="65"
            rx="3"
            fill="var(--surface)"
            stroke="var(--border)"
          />
          <rect
            width="84"
            height="65"
            rx="3"
            fill="var(--surface)"
            stroke="var(--border)"
          />
          <path
            d="m28 20-9 8 9 8m25-16 9 8-9 8m-10-20-6 24"
            stroke="var(--accent)"
            strokeWidth="1.6"
          />
          <text x="42" y="90" textAnchor="middle">
            SOURCE CODE
          </text>
        </g>
        <g className="config-node" transform="translate(51 228)">
          <rect
            width="84"
            height="48"
            rx="3"
            fill="var(--surface)"
            stroke="var(--border)"
          />
          <path
            d="M17 16h36M17 24h49M17 32h28"
            stroke="var(--muted)"
            strokeOpacity=".5"
          />
          <text x="42" y="71" textAnchor="middle">
            CONFIGURATION
          </text>
        </g>
        <g className="central-node">
          <path
            d="m300 153 45 26v52l-45 26-45-26v-52Z"
            fill="var(--soft-accent)"
            stroke="var(--accent)"
          />
          <path
            d="m300 169 31 18v36l-31 18-31-18v-36Zm-31 18 31 18 31-18m-31 18v36m0-72v36"
            stroke="var(--accent)"
          />
          <circle cx="300" cy="205" r="5" fill="var(--accent)" />
          <text x="300" y="288" textAnchor="middle">
            UNDERSTANDING LAYER
          </text>
        </g>
        <g className="architecture-node" transform="translate(442 71)">
          <rect
            x="8"
            y="-8"
            width="111"
            height="75"
            rx="3"
            fill="var(--surface)"
            stroke="var(--border)"
          />
          <rect
            width="111"
            height="75"
            rx="3"
            fill="var(--surface)"
            stroke="var(--border)"
          />
          <path
            d="M54 22v14m-29 0h58M25 36v10m58-10v10M54 36v10"
            stroke="var(--accent)"
          />
          <rect
            x="42"
            y="12"
            width="24"
            height="13"
            rx="2"
            fill="var(--soft-accent)"
            stroke="var(--accent)"
          />
          {[15, 44, 73].map((x) => (
            <rect
              key={x}
              x={x}
              y="46"
              width="20"
              height="12"
              rx="2"
              fill="var(--soft-accent)"
              stroke="var(--accent)"
            />
          ))}
          <text x="55" y="97" textAnchor="middle">
            ARCHITECTURE
          </text>
        </g>
        <g className="reason-node" transform="translate(468 187)">
          <rect
            width="87"
            height="40"
            rx="3"
            fill="var(--surface)"
            stroke="var(--border)"
          />
          <path d="m13 20 5 5 8-11M37 16h34M37 24h22" stroke="var(--accent)" />
          <text x="44" y="62" textAnchor="middle">
            THE WHY
          </text>
        </g>
        <g className="knowledge-node" transform="translate(442 280)">
          <rect
            x="8"
            y="-8"
            width="111"
            height="64"
            rx="3"
            fill="var(--surface)"
            stroke="var(--border)"
          />
          <rect
            width="111"
            height="64"
            rx="3"
            fill="var(--surface)"
            stroke="var(--border)"
          />
          <path
            d="M18 18h28v30H18zm29 0h27v30H47M24 26h15m-15 7h12m14-7h16m-16 7h13"
            stroke="var(--accent)"
          />
          <text x="55" y="86" textAnchor="middle">
            ENGINEERING KNOWLEDGE
          </text>
        </g>
        <g stroke="var(--muted)" strokeOpacity=".4">
          <path d="M15 22h10m-5-5v10M575 22h10m-5-5v10M15 403h10m-5-5v10M575 403h10m-5-5v10" />
        </g>
        <text x="24" y="395" opacity=".5">
          FIG. 01 — CONNECTING THE DOTS
        </text>
      </svg>
    </AnimatedVisual>
  );
}
