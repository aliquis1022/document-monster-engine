import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import { join } from "path";
import { buildGraph } from "./buildGraph";
import { extractReferences } from "./extractReferences";
import { segmentClauses } from "./segmentClauses";

const fixturesDir = join(__dirname, "../../../fixtures/input");

function loadFixture(name: string): string {
  return readFileSync(join(fixturesDir, name), "utf-8");
}

describe("buildGraph", () => {
  it("adds graph nodes for all clauses and carries over edges", () => {
    const clauses = segmentClauses(loadFixture("simple-contract.txt"));
    const references = extractReferences(clauses);
    const graph = buildGraph(clauses, references);

    expect(graph.nodes).toHaveLength(clauses.length);
    expect(graph.edges).toHaveLength(references.length);
    expect(graph.maxImportance).toBeGreaterThan(0);
  });

  it("marks dangling-reference sources with the scar role", () => {
    const clauses = segmentClauses(loadFixture("spec-with-dangling-refs.md"));
    const references = extractReferences(clauses);
    const graph = buildGraph(clauses, references);
    const article1 = graph.nodes.find((node) => node.clauseId === "article-1");

    expect(article1?.role).toBe("scar");
  });
});
