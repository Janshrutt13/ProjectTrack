import type { AnalysisBundle } from "../../schemas/analysis";
export function systemGraph(
  graph: AnalysisBundle["architecture"],
): AnalysisBundle["architecture"] {
  const groups = [
    ...new Set(graph.nodes.filter((n) => n.fileId).map((n) => n.group)),
  ];
  const groupId = (group: string) => `group:${group}`;
  const nodes = [
    ...groups.map((group) => {
      const members = graph.nodes.filter((n) => n.fileId && n.group === group);
      return {
        id: groupId(group),
        label: group,
        type: "module group",
        responsibility: `${members.length} source components grouped by repository directory. Open to inspect each component. This is a directory boundary, not a deployment assertion.`,
        classification: "inferred" as const,
        evidenceIds: [...new Set(members.flatMap((n) => n.evidenceIds))].slice(
          0,
          6,
        ),
        fileId: null,
        group,
      };
    }),
    ...graph.nodes.filter((n) => !n.fileId),
  ];
  const lookup = new Map(
    graph.nodes.map((n) => [n.id, n.fileId ? groupId(n.group) : n.id]),
  );
  const collected = new Map<
    string,
    AnalysisBundle["architecture"]["edges"][number]
  >();
  for (const edge of graph.edges) {
    const source = lookup.get(edge.source)!,
      target = lookup.get(edge.target)!;
    if (source === target) continue;
    const id = `${source}:${target}`;
    const existing = collected.get(id);
    if (existing) {
      existing.evidenceIds = [
        ...new Set([...existing.evidenceIds, ...edge.evidenceIds]),
      ].slice(0, 6);
    } else
      collected.set(id, {
        ...edge,
        id,
        source,
        target,
        type: "DEPENDS_ON",
        classification: "inferred",
        explanation:
          "Grouped source relationships. Expand this directory to inspect individual verified import declarations.",
      });
  }
  return { nodes, edges: [...collected.values()], groups: graph.groups };
}
