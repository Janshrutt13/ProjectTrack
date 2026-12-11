import {
  parseBundle,
  explanationSchema,
  type AnalysisBundle,
} from "../schemas/analysis";
export interface AnalysisEvent {
  type: string;
  data: Record<string, unknown>;
}
export async function analyze(
  repositoryUrl: string,
  signal: AbortSignal,
  onEvent: (event: AnalysisEvent) => void,
) {
  const response = await fetch("/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      repositoryUrl,
      difficulty: "Beginner",
      useAI: true,
    }),
    signal,
  });
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(
      error?.error?.message ?? `Analysis service returned ${response.status}.`,
    );
  }
  if (!response.body) throw new Error("Streaming is not available.");
  const reader = response.body.getReader(),
    decoder = new TextDecoder();
  let pending = "",
    complete = false;
  try {
    while (true) {
      const { done, value } = await reader.read();
      pending += decoder.decode(value, { stream: !done });
      const parts = pending.split("\n\n");
      pending = parts.pop() ?? "";
      for (const part of parts) {
        const data = part
          .split("\n")
          .filter((l) => l.startsWith("data:"))
          .map((l) => l.slice(5).trim())
          .join("\n");
        const type = part
          .split("\n")
          .find((l) => l.startsWith("event:"))
          ?.slice(6)
          .trim();
        if (data && type) {
          onEvent({ type, data: JSON.parse(data) });
          if (type === "complete" || type === "error") complete = true;
        }
      }
      if (done) break;
    }
    if (!complete)
      throw new Error(
        "The analysis connection ended early. Retry or export any partial result.",
      );
  } finally {
    reader.releaseLock();
  }
}
export async function importBundle(file: File): Promise<AnalysisBundle> {
  if (file.size > 100_000_000)
    throw new Error("Analysis files must be under 100 MB.");
  return parseBundle(JSON.parse(await file.text()));
}
export async function requestAI(
  action: string,
  bundle: AnalysisBundle,
  evidenceIds: string[],
  question: string,
  answer = "",
  history: string[] = [],
  signal?: AbortSignal,
) {
  if (bundle.fixture)
    throw new Error(
      "Live AI is disabled for the labeled fixture. Analyze a public repository to request grounded AI assistance.",
    );
  const response = await fetch(`/api/${action}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal,
    body: JSON.stringify({
      repositoryUrl: bundle.repository,
      commitSha: bundle.commitSha,
      evidence: bundle.evidence
        .filter((e) => evidenceIds.includes(e.id))
        .slice(0, 6)
        .map(({ id, path, startLine, endLine }) => ({
          id,
          path,
          startLine,
          endLine: Math.min(endLine, startLine + 120),
        })),
      question,
      answer,
      history,
      difficulty: bundle.learningProgress.difficulty,
    }),
  });
  const data = await response.json();
  if (!response.ok)
    throw new Error(data.error?.message ?? "AI assistance is unavailable.");
  const result = explanationSchema.parse(data);
  if (result.evidenceIds.some((id) => !evidenceIds.includes(id)))
    throw new Error("AI returned an invalid source reference.");
  return result;
}
