import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import { join } from "path";
import { segmentClauses } from "./segmentClauses";

const fixturesDir = join(__dirname, "../../../fixtures/input");

function loadFixture(name: string): string {
  return readFileSync(join(fixturesDir, name), "utf-8");
}

describe("segmentClauses", () => {
  it("segments the simple contract into 13 articles", () => {
    const clauses = segmentClauses(loadFixture("simple-contract.txt"));
    const articles = clauses.filter((clause) => clause.type === "article");

    expect(articles).toHaveLength(13);
    expect(articles[0].label).toBe("第1条");
    expect(articles[12].label).toBe("第13条");
  });

  it("attaches numbered paragraphs beneath the correct article", () => {
    const clauses = segmentClauses(loadFixture("simple-contract.txt"));
    const article3 = clauses.find((clause) => clause.id === "article-3");
    const paragraph1 = clauses.find(
      (clause) => clause.id === "article-3-paragraph-1"
    );

    expect(article3).toBeTruthy();
    expect(paragraph1?.parentId).toBe("article-3");
    expect(article3?.childIds).toContain("article-3-paragraph-1");
  });

  it("attaches item clauses under their paragraph when present", () => {
    const clauses = segmentClauses(loadFixture("simple-contract.txt"));
    const item = clauses.find(
      (clause) => clause.id === "article-9-paragraph-2-item-1"
    );

    expect(item?.parentId).toBe("article-9-paragraph-2");
    expect(item?.path).toBe("9.2.1");
  });

  it("detects markdown and chapter headings in the regulation fixture", () => {
    const clauses = segmentClauses(loadFixture("regulation-sample.md"));
    const headings = clauses.filter((clause) => clause.type === "heading");

    expect(headings.length).toBeGreaterThanOrEqual(4);
    expect(headings[0].label).toContain("情報セキュリティ管理規程");
  });

  it("creates deterministic ids and source ranges", () => {
    const clauses = segmentClauses(loadFixture("simple-contract.txt"));
    const ids = clauses.map((clause) => clause.id);

    expect(new Set(ids).size).toBe(ids.length);
    expect(clauses.every((clause) => clause.sourceRange.end > clause.sourceRange.start)).toBe(
      true
    );
  });
});
