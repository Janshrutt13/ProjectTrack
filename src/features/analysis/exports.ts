import type { AnalysisBundle } from "../../schemas/analysis";
export function download(
  name: string,
  content: string,
  type = "application/json",
) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function exportBundle(bundle: AnalysisBundle) {
  download(
    bundle.fixture
      ? "projecttrack-demo-example.json"
      : "projecttrack-analysis.json",
    JSON.stringify(bundle, null, 2),
  );
}
export function documentation(bundle: AnalysisBundle) {
  return `# ${bundle.fixture ? "Demo example — " : ""}${bundle.repository}\n\nCommit: ${bundle.commitSha}\n\n${bundle.overview}\n\n## Components\n\n${bundle.architecture.nodes.map((n) => `### ${n.label} (${n.classification})\n\n${n.responsibility}\n\nEvidence: ${n.evidenceIds.join(", ")}`).join("\n\n")}\n\n## Learning notes\n\n${bundle.learningModules.map((m) => `### ${m.title}\n\n${m.explanation}\n\n${m.application}\n\nTrade-off: ${m.tradeoff}`).join("\n\n")}\n\n## Limitations\n\n${bundle.coverageMetadata.limitations.join("\n\n")}`;
}
export function interviewReport(bundle: AnalysisBundle) {
  return `# ProjectTrack ${bundle.fixture ? "demo example — " : ""}interview practice\n\n${bundle.repository}\nCommit: ${bundle.commitSha}\n\n${bundle.interviewHistory.map((t, i) => `## Question ${i + 1}\n\n${t.question}\n\n### Answer\n${t.answer}\n\n### Feedback\n${t.feedback}\n\nEvidence: ${t.evidenceIds.join(", ")}`).join("\n\n")}`;
}
export function sourceUrl(bundle: AnalysisBundle, path: string, line?: number) {
  if (bundle.fixture) return undefined;
  return `${bundle.repository}/blob/${bundle.commitSha}/${path.split("/").map(encodeURIComponent).join("/")}${line ? `#L${line}` : ""}`;
}
