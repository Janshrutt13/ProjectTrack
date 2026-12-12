import { describe, it, expect } from "vitest";
import fixture from "../../public/fixtures/field-notes.json";
import { parseBundle } from "./analysis";
import { cacheKey } from "../services/cacheKey";
import { systemGraph } from "../features/architecture/graphViews";
describe("versioned analysis bundles", () => {
  it("accepts local demo identity only for a labeled example", () => {
    const b = structuredClone(fixture);
    expect(parseBundle(b).repository).toBe("local:field-notes");
    b.fixture = false;
    expect(() => parseBundle(b)).toThrow();
  });
  it("includes source-backed offline notes for every demo source file", () => {
    const b = parseBundle(fixture);
    for (const file of b.importantCode) {
      const reference = b.generatedExplanations[`demo:${file.path}`];
      expect(reference?.verdict).toBe("not_evaluated");
      expect(
        reference.evidenceIds.every((id) =>
          b.evidence.some((e) => e.id === id && e.path === file.path),
        ),
      ).toBe(true);
    }
  });
  it("rejects prerequisite cycles", () => {
    const b = structuredClone(fixture);
    b.learningModules[0].prerequisites = [b.learningModules[0].id];
    expect(() => parseBundle(b)).toThrow();
  });
  it("round trips cached feedback for long answers", async () => {
    const b = parseBundle(fixture),
      key = await cacheKey("answer".repeat(1000));
    b.generatedExplanations[key] = {
      title: "Feedback",
      text: "Source-grounded feedback",
      evidenceIds: [b.evidence[0].id],
      classification: "inferred",
      rubricFeedback: [],
      followUp: "Explain the failure case",
      verdict: "partial",
    };
    expect(
      parseBundle(JSON.parse(JSON.stringify(b))).generatedExplanations[key]
        .verdict,
    ).toBe("partial");
    expect(key.length).toBeLessThan(250);
  });
  it("groups directories without dangling edges or changing source graph", () => {
    const b = parseBundle(fixture),
      original = JSON.stringify(b.architecture),
      graph = systemGraph(b.architecture);
    const ids = new Set(graph.nodes.map((n) => n.id));
    expect(graph.nodes.some((n) => n.id.startsWith("group:"))).toBe(true);
    expect(
      graph.edges.every(
        (e) => ids.has(e.source) && ids.has(e.target) && e.source !== e.target,
      ),
    ).toBe(true);
    expect(JSON.stringify(b.architecture)).toBe(original);
  });
  it("validates the backend-generated fixture and round trips learning history", () => {
    const bundle = parseBundle(fixture);
    bundle.learningProgress.studied = [bundle.learningModules[0].id];
    expect(
      parseBundle(JSON.parse(JSON.stringify(bundle))).learningProgress.studied,
    ).toEqual(bundle.learningProgress.studied);
  });
  it.each(["schema", "edge", "source", "url", "progress"])(
    "rejects invalid %s data",
    (kind) => {
      const b = structuredClone(fixture);
      if (kind === "schema") b.schemaVersion = "2.0";
      if (kind === "edge") b.architecture.edges[0].target = "missing";
      if (kind === "source") b.evidence[0].endLine = 999999;
      if (kind === "url") b.resources[0].url = "javascript:alert(1)";
      if (kind === "progress")
        b.learningProgress.studied = ["missing"] as never[];
      expect(() => parseBundle(b)).toThrow();
    },
  );
});
