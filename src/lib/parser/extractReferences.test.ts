import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import { join } from "path";
import { extractReferences } from "./extractReferences";
import { segmentClauses } from "./segmentClauses";

const fixturesDir = join(__dirname, "../../../fixtures/input");

function loadFixture(name: string): string {
  return readFileSync(join(fixturesDir, name), "utf-8");
}

describe("extractReferences", () => {
  it("extracts explicit article and article-paragraph references", () => {
    const clauses = segmentClauses(loadFixture("simple-contract.txt"));
    const references = extractReferences(clauses);

    expect(
      references.some(
        (reference) =>
          reference.rawText === "第2条" && reference.targetId === "article-2"
      )
    ).toBe(true);

    expect(
      references.some(
        (reference) =>
          reference.rawText === "第3条第1項" &&
          reference.targetId === "article-3-paragraph-1"
      )
    ).toBe(true);
  });

  it("marks unresolved references as dangling", () => {
    const clauses = segmentClauses(loadFixture("spec-with-dangling-refs.md"));
    const references = extractReferences(clauses);
    const dangling = references.filter((reference) => reference.isDangling);

    expect(dangling.length).toBeGreaterThanOrEqual(2);
    expect(dangling.map((reference) => reference.rawText)).toContain("第99条");
    expect(dangling.map((reference) => reference.rawText)).toContain("第4項");
  });
});
