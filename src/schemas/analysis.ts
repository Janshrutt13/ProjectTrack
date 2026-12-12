import { z } from "zod";
const text = z.string().max(200000);
const ids = z.array(z.string().max(250)).max(5000);
const classification = z.enum(["verified", "inferred", "suggested"]);
export const evidenceSchema = z
  .object({
    id: text,
    path: text,
    startLine: z.number().int().min(1),
    endLine: z.number().int().min(1),
    commitSha: text,
    classification,
    explanation: text,
  })
  .strict();
const nodeSchema = z
  .object({
    id: text,
    label: text,
    type: text,
    responsibility: text,
    classification,
    evidenceIds: ids,
    fileId: text.nullable(),
    group: text,
  })
  .strict();
const edgeSchema = z
  .object({
    id: text,
    source: text,
    target: text,
    type: text,
    explanation: text,
    classification,
    evidenceIds: ids,
  })
  .strict();
const graphSchema = z
  .object({
    nodes: z.array(nodeSchema).max(5000),
    edges: z.array(edgeSchema).max(10000),
    groups: ids,
  })
  .strict();
export const explanationSchema = z
  .object({
    title: text,
    text,
    evidenceIds: ids,
    classification: z.enum(["inferred", "suggested"]),
    rubricFeedback: z.array(text),
    followUp: text,
    verdict: z
      .enum(["correct", "partial", "incorrect", "not_evaluated"])
      .default("not_evaluated"),
  })
  .strict();
export const bundleSchema = z
  .object({
    schemaVersion: z.literal("1.0"),
    repository: text,
    branch: text,
    commitSha: text,
    analyzedAt: text,
    fixture: z.boolean(),
    overview: text,
    techStack: z.array(
      z
        .object({
          name: text,
          category: text,
          description: text,
          usage: z.enum(["imported", "installed"]),
          evidenceIds: ids,
        })
        .strict(),
    ),
    architecture: graphSchema,
    knowledgeGraph: graphSchema,
    systemFlows: z.array(
      z
        .object({
          id: text,
          title: text,
          classification: z.literal("inferred"),
          description: text,
          steps: z.array(
            z
              .object({
                nodeId: text,
                title: text,
                explanation: text,
                evidenceIds: ids,
              })
              .strict(),
          ),
        })
        .strict(),
    ),
    importantCode: z
      .array(
        z
          .object({
            id: text,
            path: text,
            language: text,
            content: text,
            role: text,
            reasons: z.array(text),
            symbols: z.array(
              z
                .object({
                  name: text,
                  kind: text,
                  startLine: z.number().int().min(1),
                  endLine: z.number().int().min(1),
                })
                .strict(),
            ),
            evidenceIds: ids,
          })
          .strict(),
      )
      .max(500),
    learningModules: z.array(
      z
        .object({
          id: text,
          title: text,
          objective: text,
          concept: text,
          explanation: text,
          application: text,
          tradeoff: text,
          misconception: text,
          checkpoint: text,
          prerequisites: ids,
          nodeIds: ids,
          evidenceIds: ids,
          resourceIds: ids,
        })
        .strict(),
    ),
    assessmentQuestions: z.array(
      z
        .object({
          id: text,
          moduleId: text,
          kind: z.enum([
            "multiple-choice",
            "written",
            "scenario",
            "code-comprehension",
            "component",
            "trace",
            "reasoning",
          ]),
          prompt: text,
          options: z.array(text),
          correctIndex: z.number().int().nullable(),
          explanation: text,
          rubric: z.array(text),
          evidenceIds: ids,
        })
        .strict(),
    ),
    interviewQuestions: z.array(
      z
        .object({
          id: text,
          moduleId: text,
          kind: z.enum([
            "multiple-choice",
            "written",
            "scenario",
            "code-comprehension",
            "component",
            "trace",
            "reasoning",
          ]),
          prompt: text,
          options: z.array(text),
          correctIndex: z.number().int().nullable(),
          explanation: text,
          rubric: z.array(text),
          evidenceIds: ids,
        })
        .strict(),
    ),
    resources: z.array(
      z
        .object({
          id: text,
          title: text,
          url: z
            .string()
            .url()
            .refine((s) => s.startsWith("https://")),
          relevance: text,
          technology: text,
          difficulty: text,
        })
        .strict(),
    ),
    evidence: z.array(evidenceSchema).max(10000),
    analysisWarnings: z.array(text),
    coverageMetadata: z
      .object({
        analyzedFiles: z.number().int().min(0),
        skippedFiles: z.number().int().min(0),
        languages: ids,
        unresolvedDependencies: z.array(text),
        limitations: z.array(text),
        partial: z.boolean(),
      })
      .strict(),
    learningProgress: z
      .object({
        studied: ids,
        mastered: ids,
        difficulty: z.enum(["Beginner", "Intermediate", "Advanced"]),
        objective: text,
      })
      .strict(),
    assessmentHistory: z
      .array(
        z
          .object({
            questionId: text,
            answer: text,
            result: text,
            feedback: text,
            at: text,
          })
          .strict(),
      )
      .max(1000),
    interviewHistory: z
      .array(
        z
          .object({
            question: text,
            answer: text,
            feedback: text,
            evidenceIds: ids,
            at: text,
          })
          .strict(),
      )
      .max(1000),
    generatedExplanations: z.record(z.string().max(250), explanationSchema),
  })
  .strict()
  .superRefine((b, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: "custom", message });
    const nodes = new Set(b.architecture.nodes.map((n) => n.id)),
      evidence = new Set(b.evidence.map((e) => e.id)),
      files = new Map(b.importantCode.map((f) => [f.path, f])),
      modules = new Set(b.learningModules.map((m) => m.id));
    const check = (refs: string[], pool: Set<string>, label: string) => {
      if (refs.some((id) => !pool.has(id))) fail(`Invalid ${label} reference`);
    };
    if (
      nodes.size !== b.architecture.nodes.length ||
      evidence.size !== b.evidence.length ||
      files.size !== b.importantCode.length
    )
      fail("Duplicate identifiers");
    if (
      !(b.fixture && b.repository === "local:field-notes") &&
      !/^https:\/\/github\.com\/[\w-]+\/[\w.-]+$/.test(b.repository)
    )
      fail("Invalid repository URL");
    if (!/^[a-f0-9]{40}$/.test(b.commitSha)) fail("Invalid pinned commit");
    for (const e of b.evidence) {
      const f = files.get(e.path);
      if (
        !f ||
        e.endLine < e.startLine ||
        e.endLine > f.content.split("\n").length ||
        e.commitSha !== b.commitSha
      )
        fail("Invalid source evidence");
    }
    for (const g of [b.architecture, b.knowledgeGraph]) {
      const ns = new Set(g.nodes.map((n) => n.id));
      if (
        ns.size !== g.nodes.length ||
        new Set(g.edges.map((e) => e.id)).size !== g.edges.length
      )
        fail("Duplicate graph identifiers");
      for (const n of g.nodes) {
        check(n.evidenceIds, evidence, "evidence");
        if (n.fileId && !b.importantCode.some((f) => f.id === n.fileId))
          fail("Invalid source file");
      }
      for (const e of g.edges) {
        check([e.source, e.target], ns, "graph");
        check(e.evidenceIds, evidence, "evidence");
      }
    }
    for (const f of b.importantCode) {
      check(f.evidenceIds, evidence, "evidence");
      if (
        f.path.startsWith("/") ||
        f.path.split("/").includes("..") ||
        f.path.includes("\\") ||
        f.path.includes(":") ||
        f.path.includes("\0")
      )
        fail("Unsafe source path");
      for (const s of f.symbols)
        if (
          s.startLine < 1 ||
          s.endLine < s.startLine ||
          s.endLine > f.content.split("\n").length
        )
          fail("Invalid symbol range");
    }
    for (const flow of b.systemFlows)
      for (const step of flow.steps) {
        check([step.nodeId], nodes, "flow");
        check(step.evidenceIds, evidence, "evidence");
      }
    for (const m of b.learningModules) {
      check(m.nodeIds, nodes, "module");
      check(m.prerequisites, modules, "prerequisite");
      check(m.evidenceIds, evidence, "evidence");
      check(m.resourceIds, new Set(b.resources.map((r) => r.id)), "resource");
    }
    for (const q of [...b.assessmentQuestions, ...b.interviewQuestions]) {
      check([q.moduleId], modules, "module");
      check(q.evidenceIds, evidence, "evidence");
      if (
        q.correctIndex !== null &&
        (q.correctIndex < 0 || q.correctIndex >= q.options.length)
      )
        fail("Invalid answer index");
      if (q.options.length > 0 && q.correctIndex === null)
        fail("Missing objective answer");
    }
    const visiting = new Set<string>(),
      visited = new Set<string>();
    const lessonMap = new Map(b.learningModules.map((m) => [m.id, m]));
    function visit(id: string) {
      if (visiting.has(id)) {
        fail("Cyclic lesson prerequisites");
        return;
      }
      if (visited.has(id)) return;
      visiting.add(id);
      for (const dep of lessonMap.get(id)?.prerequisites ?? []) visit(dep);
      visiting.delete(id);
      visited.add(id);
    }
    for (const id of modules) visit(id);
    const questions = new Set(b.assessmentQuestions.map((q) => q.id));
    for (const attempt of b.assessmentHistory)
      check([attempt.questionId], questions, "assessment history");
    for (const turn of b.interviewHistory)
      check(turn.evidenceIds, evidence, "interview history");
    for (const t of b.techStack) check(t.evidenceIds, evidence, "technology");
    if (
      modules.size !== b.learningModules.length ||
      questions.size !== b.assessmentQuestions.length ||
      new Set(b.importantCode.map((f) => f.id)).size !== b.importantCode.length
    )
      fail("Duplicate entity IDs");
    check(
      [...b.learningProgress.studied, ...b.learningProgress.mastered],
      modules,
      "progress",
    );
    for (const e of Object.values(b.generatedExplanations))
      check(e.evidenceIds, evidence, "evidence");
  });
export type AnalysisBundle = z.infer<typeof bundleSchema>;
export type ArchitectureNode = z.infer<typeof nodeSchema>;
export type Explanation = z.infer<typeof explanationSchema>;
export type Section =
  | "overview"
  | "architecture"
  | "flows"
  | "code"
  | "learn"
  | "assessments"
  | "interview"
  | "resources";
export function parseBundle(raw: unknown) {
  return bundleSchema.parse(raw);
}
