import { useEffect, useMemo, useState, useRef, memo } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Handle,
  Position,
  MarkerType,
  type NodeProps,
  type Node as FlowNode,
} from "@xyflow/react";
import ELK from "elkjs/lib/elk.bundled.js";
import "@xyflow/react/dist/style.css";
import { Box, Maximize, RotateCcw, Download } from "lucide-react";
import { useWorkspace } from "../../store/workspace";
import { download } from "../analysis/exports";
import { systemGraph } from "./graphViews";
const elk = new ELK();
const ComponentNode = memo(function ComponentNode({ data }: NodeProps) {
  return (
    <div>
      <Handle
        type="target"
        position={data.vertical ? Position.Top : Position.Left}
      />
      <button
        type="button"
        className="architecture-node-card"
        title={String(data.description)}
        style={{ textAlign: "left" }}
      >
        <span className="ws-label">{String(data.kind)}</span>
        <strong>
          <Box size={16} />
          {String(data.label)}
        </strong>
        <small>{String(data.classification)}</small>
      </button>
      <Handle
        type="source"
        position={data.vertical ? Position.Bottom : Position.Right}
      />
    </div>
  );
});
const nodeTypes = { component: ComponentNode };
export default function Architecture() {
  const { bundle, selectNode, selectEdge, graphFocus, openDependencies } =
    useWorkspace();
  const [level, setLevel] = useState("component"),
    [query, setQuery] = useState(""),
    [group, setGroup] = useState("all"),
    [direction, setDirection] = useState("RIGHT"),
    [positions, setPositions] = useState<
      Record<string, { x: number; y: number }>
    >({}),
    [reset, setReset] = useState(0),
    [readyLayout, setReadyLayout] = useState(""),
    [hover, setHover] = useState<string | null>(null),
    [layoutError, setLayoutError] = useState("");
  const container = useRef<HTMLDivElement>(null);
  const graph = useMemo(
    () =>
      !bundle
        ? undefined
        : level === "dependency"
          ? bundle.knowledgeGraph
          : level === "system"
            ? systemGraph(bundle.architecture)
            : bundle.architecture,
    [bundle, level],
  );
  const filtered = useMemo(() => {
    if (!graph) return [];
    let values = graph.nodes.filter(
      (n) =>
        (group === "all" || n.group === group) &&
        `${n.label} ${n.type}`.toLowerCase().includes(query.toLowerCase()),
    );
    if (graphFocus && level !== "system") {
      const adjacent = new Set([
        graphFocus,
        ...graph.edges
          .filter((e) => e.source === graphFocus || e.target === graphFocus)
          .flatMap((e) => [e.source, e.target]),
      ]);
      values = values.filter(
        (n) => adjacent.has(n.id) || n.fileId === graphFocus,
      );
    }
    return values.slice(0, 80);
  }, [graph, query, group, level, graphFocus]);
  const edges = useMemo(
    () =>
      graph?.edges.filter(
        (e) =>
          filtered.some((n) => n.id === e.source) &&
          filtered.some((n) => n.id === e.target),
      ) ?? [],
    [graph, filtered],
  );
  const layoutKey = JSON.stringify([
    direction,
    reset,
    filtered.map((n) => n.id),
    edges.map((e) => [e.id, e.source, e.target]),
  ]);
  useEffect(() => {
    let cancelled = false;
    elk
      .layout({
        id: "root",
        layoutOptions: {
          "elk.algorithm": "layered",
          "elk.direction": direction,
          "elk.spacing.nodeNode": "40",
          "elk.layered.spacing.nodeNodeBetweenLayers": "75",
        },
        children: filtered.map((n) => ({ id: n.id, width: 210, height: 94 })),
        edges: edges.map((e) => ({
          id: e.id,
          sources: [e.source],
          targets: [e.target],
        })),
      })
      .then((layout) => {
        if (!cancelled) {
          setPositions(
            Object.fromEntries(
              (layout.children ?? []).map((n) => [
                n.id,
                { x: n.x ?? 0, y: n.y ?? 0 },
              ]),
            ),
          );
          setReadyLayout(layoutKey);
          setLayoutError("");
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLayoutError("Automatic layout failed. Try resetting the layout.");
          setPositions(
            Object.fromEntries(
              filtered.map((n, i) => [
                n.id,
                { x: (i % 4) * 260, y: Math.floor(i / 4) * 140 },
              ]),
            ),
          );
          setReadyLayout(layoutKey);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [filtered, edges, direction, reset, layoutKey]);
  if (!bundle || !graph) return null;
  const connected = new Set([
    hover,
    ...edges
      .filter((e) => e.source === hover || e.target === hover)
      .flatMap((e) => [e.source, e.target]),
  ]);
  const flowNodes: FlowNode[] = filtered.map((n) => ({
    id: n.id,
    type: "component",
    className: "nopan",
    position: positions[n.id] ?? { x: 0, y: 0 },
    data: {
      label: n.label,
      kind: n.type,
      description: n.responsibility,
      classification: n.classification,
      vertical: direction === "DOWN",
    },
    style: { opacity: hover && !connected.has(n.id) ? 0.25 : 1 },
    ariaLabel: `${n.label}: ${n.responsibility}`,
  }));
  function exportDiagram() {
    if (!bundle) return;
    const escape = (v: string) =>
      v.replace(
        /[&<>"']/g,
        (c) =>
          ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&apos;",
          })[c]!,
      );
    const width = Math.max(600, ...flowNodes.map((n) => n.position.x + 240)),
      height = Math.max(300, ...flowNodes.map((n) => n.position.y + 130));
    download(
      bundle.fixture
        ? "projecttrack-demo-example.svg"
        : "projecttrack-architecture.svg",
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><title>${bundle.fixture ? "ProjectTrack demo example" : "ProjectTrack architecture"}</title><rect width="100%" height="100%" fill="#f5f5f0"/>${edges
        .map((e) => {
          const a = positions[e.source],
            b = positions[e.target];
          return a && b
            ? `<path d="M${a.x + 210} ${a.y + 47} L${b.x} ${b.y + 47}" stroke="#657a53" fill="none" ${e.classification !== "verified" ? 'stroke-dasharray="5 5"' : ""}/>`
            : "";
        })
        .join("")}${filtered
        .map((n) => {
          const p = positions[n.id] ?? { x: 0, y: 0 };
          return `<g transform="translate(${p.x},${p.y})"><rect width="210" height="94" rx="4" fill="white" stroke="#657a53"/><text x="12" y="30" font-family="sans-serif" font-size="13">${escape(n.label)}</text><text x="12" y="56" font-family="sans-serif" font-size="11">${escape(n.type)}</text><text x="12" y="78" font-family="sans-serif" font-size="10">${escape(n.classification)}</text></g>`;
        })
        .join("")}</svg>`,
      "image/svg+xml",
    );
  }
  return (
    <div className="ws-page graph-page" ref={container}>
      <div className="ws-page-heading">
        <div>
          <span className="ws-label">EXPLORE / ARCHITECTURE</span>
          <h1>The connections behind the code.</h1>
        </div>
        <button
          className="ws-icon"
          aria-label="Toggle graph fullscreen"
          onClick={() => {
            if (document.fullscreenElement) void document.exitFullscreen();
            else
              void container.current
                ?.requestFullscreen()
                .catch(() =>
                  setLayoutError("Fullscreen is unavailable in this browser."),
                );
          }}
        >
          <Maximize size={18} />
        </button>
      </div>
      <div className="graph-toolbar">
        <label>
          View
          <select
            aria-label="Graph view"
            value={level}
            onChange={(e) => {
              setLevel(e.target.value);
              setGroup("all");
            }}
          >
            <option value="system">System overview</option>
            <option value="component">Components</option>
            <option value="dependency">Files & symbols</option>
          </select>
        </label>
        <input
          aria-label="Search architecture"
          placeholder="Find a component…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <label>
          Group
          <select
            aria-label="Graph group"
            value={group}
            onChange={(e) => setGroup(e.target.value)}
          >
            <option value="all">All groups</option>
            {graph.groups.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </label>
        <select
          aria-label="Graph direction"
          value={direction}
          onChange={(e) => setDirection(e.target.value)}
        >
          <option value="RIGHT">Horizontal</option>
          <option value="DOWN">Vertical</option>
        </select>
        <button
          className="ws-icon"
          aria-label="Reset layout"
          onClick={() => setReset((r) => r + 1)}
        >
          <RotateCcw size={17} />
        </button>
        <button
          className="ws-icon"
          aria-label="Export architecture SVG"
          onClick={exportDiagram}
        >
          <Download size={17} />
        </button>
      </div>
      <p className="graph-legend">
        Solid = verified import · Dashed = inference · Showing {filtered.length}{" "}
        of {graph.nodes.length} entities. Use groups to focus large graphs.
      </p>
      {level === "system" && (
        <p className="graph-legend">
          Directory groups are source boundaries, not deployed services. Select
          a group to expand it.
        </p>
      )}
      {graphFocus && (
        <button className="ws-button" onClick={() => openDependencies(null)}>
          Clear component focus
        </button>
      )}
      {layoutError && <p role="alert">{layoutError}</p>}
      <div className="graph-canvas">
        {readyLayout !== layoutKey ? (
          <p className="ws-empty" role="status">
            Arranging source relationships…
          </p>
        ) : (
          <ReactFlow
            key={layoutKey}
            nodes={flowNodes}
            edges={edges.map((e) => ({
              id: e.id,
              source: e.source,
              target: e.target,
              label: e.type,
              markerEnd: { type: MarkerType.ArrowClosed },
              style: {
                stroke:
                  e.classification === "verified"
                    ? "var(--accent)"
                    : "var(--muted)",
                strokeDasharray:
                  e.classification === "verified" ? undefined : "5 5",
                opacity:
                  hover && e.source !== hover && e.target !== hover ? 0.2 : 1,
              },
              animated: false,
            }))}
            nodeTypes={nodeTypes}
            fitView
            minZoom={0.1}
            maxZoom={2}
            onNodeClick={(_, n) => {
              if (n.id.startsWith("group:")) {
                setGroup(n.id.slice(6));
                setLevel("component");
              } else selectNode(n.id);
            }}
            onEdgeClick={(_, e) => {
              if (level === "system") {
                setLevel("component");
                setGroup("all");
              } else selectEdge(e.id);
            }}
            onNodeMouseEnter={(_, n) => setHover(n.id)}
            onNodeMouseLeave={() => setHover(null)}
            nodesDraggable={false}
            nodesFocusable={false}
            autoPanOnNodeFocus={false}
            proOptions={{ hideAttribution: true }}
          >
            <Background color="var(--border)" gap={22} />
            <Controls />
            {filtered.length > 12 && <MiniMap pannable zoomable />}
          </ReactFlow>
        )}
      </div>
      <details className="graph-text">
        <summary>Accessible component and relationship list</summary>
        <div>
          {filtered.map((n) => (
            <button
              key={n.id}
              onClick={() => {
                if (n.id.startsWith("group:")) {
                  setGroup(n.id.slice(6));
                  setLevel("component");
                } else selectNode(n.id);
              }}
            >
              {n.label} — {n.type} ({n.classification})
            </button>
          ))}
          {edges.map((e) => (
            <button
              key={e.id}
              onClick={() => {
                if (level === "system") {
                  setLevel("component");
                  setGroup("all");
                } else selectEdge(e.id);
              }}
            >
              {graph.nodes.find((n) => n.id === e.source)?.label} →{" "}
              {graph.nodes.find((n) => n.id === e.target)?.label}: {e.type}
            </button>
          ))}
        </div>
      </details>
    </div>
  );
}
