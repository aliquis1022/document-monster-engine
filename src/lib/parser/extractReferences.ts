import type { ClauseReference, ClauseSegment, ReferenceType } from "@/types";

type MatchDescriptor = {
  rawText: string;
  type: ReferenceType;
  article: number | null;
  paragraph: number | null;
  item: number | null;
  start: number;
  end: number;
};

const REFERENCE_PATTERNS: Array<{
  type: ReferenceType;
  regex: RegExp;
  pick: (match: RegExpExecArray) => Omit<MatchDescriptor, "type" | "start" | "end">;
}> = [
  {
    type: "article-paragraph-item",
    regex:
      /第\s*([0-9０-９一二三四五六七八九十百千]+)\s*条\s*第\s*([0-9０-９一二三四五六七八九十百千]+)\s*項\s*第\s*([0-9０-９一二三四五六七八九十百千]+)\s*号/g,
    pick: (match) => ({
      rawText: match[0],
      article: parseJapaneseNumber(match[1]),
      paragraph: parseJapaneseNumber(match[2]),
      item: parseJapaneseNumber(match[3]),
    }),
  },
  {
    type: "article-item",
    regex:
      /第\s*([0-9０-９一二三四五六七八九十百千]+)\s*条\s*第\s*([0-9０-９一二三四五六七八九十百千]+)\s*号/g,
    pick: (match) => ({
      rawText: match[0],
      article: parseJapaneseNumber(match[1]),
      paragraph: null,
      item: parseJapaneseNumber(match[2]),
    }),
  },
  {
    type: "article-paragraph",
    regex:
      /第\s*([0-9０-９一二三四五六七八九十百千]+)\s*条\s*第\s*([0-9０-９一二三四五六七八九十百千]+)\s*項/g,
    pick: (match) => ({
      rawText: match[0],
      article: parseJapaneseNumber(match[1]),
      paragraph: parseJapaneseNumber(match[2]),
      item: null,
    }),
  },
  {
    type: "article",
    regex: /第\s*([0-9０-９一二三四五六七八九十百千]+)\s*条/g,
    pick: (match) => ({
      rawText: match[0],
      article: parseJapaneseNumber(match[1]),
      paragraph: null,
      item: null,
    }),
  },
  {
    type: "paragraph",
    regex: /第\s*([0-9０-９一二三四五六七八九十百千]+)\s*項/g,
    pick: (match) => ({
      rawText: match[0],
      article: null,
      paragraph: parseJapaneseNumber(match[1]),
      item: null,
    }),
  },
  {
    type: "item",
    regex: /第\s*([0-9０-９一二三四五六七八九十百千]+)\s*号/g,
    pick: (match) => ({
      rawText: match[0],
      article: null,
      paragraph: null,
      item: parseJapaneseNumber(match[1]),
    }),
  },
];

function normalizeDigits(value: string): string {
  return value.replace(/[０-９]/g, (char) =>
    String.fromCharCode(char.charCodeAt(0) - 0xfee0)
  );
}

function parseJapaneseNumber(value: string): number {
  const normalized = normalizeDigits(value);
  if (/^\d+$/.test(normalized)) {
    return parseInt(normalized, 10);
  }

  const digitMap: Record<string, number> = {
    一: 1,
    二: 2,
    三: 3,
    四: 4,
    五: 5,
    六: 6,
    七: 7,
    八: 8,
    九: 9,
  };
  const unitMap: Record<string, number> = {
    十: 10,
    百: 100,
    千: 1000,
  };

  let total = 0;
  let current = 0;

  for (const char of normalized) {
    if (char in digitMap) {
      current = digitMap[char];
      continue;
    }

    if (char in unitMap) {
      const base = current === 0 ? 1 : current;
      total += base * unitMap[char];
      current = 0;
    }
  }

  return total + current;
}

function clauseTargetKey(
  article: number | null,
  paragraph: number | null,
  item: number | null
): string {
  return [
    article ?? "x",
    paragraph ?? "x",
    item ?? "x",
  ].join(":");
}

function buildClauseLookup(clauses: ClauseSegment[]): Map<string, ClauseSegment> {
  const lookup = new Map<string, ClauseSegment>();

  for (const clause of clauses) {
    lookup.set(
      clauseTargetKey(
        clause.address.article,
        clause.address.paragraph,
        clause.address.item
      ),
      clause
    );
  }

  return lookup;
}

function findMatches(text: string): MatchDescriptor[] {
  const takenRanges: Array<{ start: number; end: number }> = [];
  const matches: MatchDescriptor[] = [];

  for (const pattern of REFERENCE_PATTERNS) {
    pattern.regex.lastIndex = 0;

    for (let match = pattern.regex.exec(text); match; match = pattern.regex.exec(text)) {
      const start = match.index;
      const end = start + match[0].length;
      const overlaps = takenRanges.some(
        (range) => !(end <= range.start || start >= range.end)
      );
      if (overlaps) {
        continue;
      }

      takenRanges.push({ start, end });
      matches.push({
        ...pattern.pick(match),
        type: pattern.type,
        start,
        end,
      });
    }
  }

  return matches.sort((left, right) => left.start - right.start);
}

function resolveTarget(
  source: ClauseSegment,
  match: MatchDescriptor,
  lookup: Map<string, ClauseSegment>
): ClauseSegment | null {
  const resolvedArticle = match.article ?? source.address.article;
  const resolvedParagraph = match.paragraph ?? source.address.paragraph;
  const resolvedItem = match.item ?? null;

  const exact = lookup.get(
    clauseTargetKey(resolvedArticle, resolvedParagraph, resolvedItem)
  );
  if (exact) {
    return exact;
  }

  if (match.type === "item" && resolvedArticle !== null) {
    return (
      lookup.get(clauseTargetKey(resolvedArticle, null, resolvedItem)) ??
      lookup.get(clauseTargetKey(resolvedArticle, source.address.paragraph, resolvedItem)) ??
      null
    );
  }

  if (match.type === "paragraph") {
    return lookup.get(clauseTargetKey(resolvedArticle, resolvedParagraph, null)) ?? null;
  }

  return (
    lookup.get(clauseTargetKey(resolvedArticle, resolvedParagraph, resolvedItem)) ??
    lookup.get(clauseTargetKey(resolvedArticle, null, null)) ??
    null
  );
}

function normalizedReferenceLabel(match: MatchDescriptor, source: ClauseSegment): string {
  const article = match.article ?? source.address.article;
  const paragraph = match.paragraph;
  const item = match.item;

  let label = article !== null ? `第${article}条` : "";
  if (paragraph !== null) {
    label += `第${paragraph}項`;
  }
  if (item !== null) {
    label += `第${item}号`;
  }
  return label || match.rawText;
}

export function extractReferences(clauses: ClauseSegment[]): ClauseReference[] {
  const lookup = buildClauseLookup(clauses);
  const references: ClauseReference[] = [];
  let referenceIndex = 0;

  for (const clause of clauses) {
    const matches = findMatches(clause.normalizedText);
    for (const match of matches) {
      const target = resolveTarget(clause, match, lookup);
      if (target?.id === clause.id) {
        continue;
      }

      references.push({
        id: `ref-${referenceIndex}`,
        sourceId: clause.id,
        targetId: target?.id ?? null,
        rawText: match.rawText,
        normalizedTarget: normalizedReferenceLabel(match, clause),
        type: match.type,
        isDangling: target === null,
      });
      referenceIndex += 1;
    }
  }

  return references;
}
