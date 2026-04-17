import { preprocess } from "./preprocess";
import type { ClauseAddress, ClauseSegment, ClauseType } from "@/types";

const ARTICLE_RE = /^第\s*([0-9０-９一二三四五六七八九十百千]+)\s*条(?:\s+|　|$)/;
const PARAGRAPH_RE = /^第\s*([0-9０-９一二三四五六七八九十百千]+)\s*項(?:\s+|　|$)/;
const ITEM_RE = /^第\s*([0-9０-９一二三四五六七八九十百千]+)\s*号(?:\s+|　|$)/;
const NUMBERED_PARAGRAPH_RE = /^([0-9０-９]+)[\s　]+/;
const PAREN_ITEM_RE = /^[（(]([0-9０-９]+)[)）]/;
const HEADING_RE =
  /^(#{1,6}\s+|第\s*[0-9０-９一二三四五六七八九十百千]+\s*[章節編部]\s*)/;

type LineClass =
  | { kind: "article"; label: string; number: number }
  | { kind: "paragraph"; label: string; number: number }
  | { kind: "item"; label: string; number: number }
  | { kind: "heading"; label: string }
  | { kind: "blank" }
  | { kind: "continuation" };

interface PendingSegment {
  type: ClauseType;
  label: string;
  startOffset: number;
  lines: string[];
  address: ClauseAddress;
}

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

function detectItemNumber(line: string): number | null {
  const parenMatch = line.match(PAREN_ITEM_RE);
  if (parenMatch) {
    return parseJapaneseNumber(parenMatch[1]);
  }

  const kanjiMatch = line.match(/^([一二三四五六七八九十]+)\s+/);
  if (kanjiMatch) {
    return parseJapaneseNumber(kanjiMatch[1]);
  }

  return null;
}

function classifyLine(line: string): LineClass {
  const trimmed = line.trim();
  if (trimmed.length === 0) {
    return { kind: "blank" };
  }

  const articleMatch = trimmed.match(ARTICLE_RE);
  if (articleMatch) {
    const number = parseJapaneseNumber(articleMatch[1]);
    return {
      kind: "article",
      label: `第${number}条`,
      number,
    };
  }

  if (HEADING_RE.test(trimmed)) {
    return {
      kind: "heading",
      label: trimmed.replace(/^#{1,6}\s+/, ""),
    };
  }

  const paragraphMatch = trimmed.match(PARAGRAPH_RE);
  if (paragraphMatch) {
    const number = parseJapaneseNumber(paragraphMatch[1]);
    return {
      kind: "paragraph",
      label: `第${number}項`,
      number,
    };
  }

  const numberedParagraphMatch = trimmed.match(NUMBERED_PARAGRAPH_RE);
  if (numberedParagraphMatch) {
    const number = parseJapaneseNumber(numberedParagraphMatch[1]);
    return {
      kind: "paragraph",
      label: `第${number}項`,
      number,
    };
  }

  const itemMatch = trimmed.match(ITEM_RE);
  if (itemMatch) {
    const number = parseJapaneseNumber(itemMatch[1]);
    return {
      kind: "item",
      label: `第${number}号`,
      number,
    };
  }

  const itemNumber = detectItemNumber(trimmed);
  if (itemNumber !== null) {
    return {
      kind: "item",
      label: `第${itemNumber}号`,
      number: itemNumber,
    };
  }

  return { kind: "continuation" };
}

function createId(type: ClauseType, order: number, address: ClauseAddress): string {
  if (type === "article" && address.article !== null) {
    return `article-${address.article}`;
  }

  if (
    type === "paragraph" &&
    address.article !== null &&
    address.paragraph !== null
  ) {
    return `article-${address.article}-paragraph-${address.paragraph}`;
  }

  if (
    type === "item" &&
    address.article !== null &&
    address.item !== null
  ) {
    if (address.paragraph !== null) {
      return `article-${address.article}-paragraph-${address.paragraph}-item-${address.item}`;
    }

    return `article-${address.article}-item-${address.item}`;
  }

  return `${type}-${order}`;
}

function createPath(type: ClauseType, order: number, address: ClauseAddress): string {
  if (type === "article" && address.article !== null) {
    return `${address.article}`;
  }

  if (
    type === "paragraph" &&
    address.article !== null &&
    address.paragraph !== null
  ) {
    return `${address.article}.${address.paragraph}`;
  }

  if (
    type === "item" &&
    address.article !== null &&
    address.item !== null
  ) {
    if (address.paragraph !== null) {
      return `${address.article}.${address.paragraph}.${address.item}`;
    }

    return `${address.article}.0.${address.item}`;
  }

  return `${order}`;
}

function parentIdFor(type: ClauseType, address: ClauseAddress): string | null {
  if (type === "paragraph" && address.article !== null) {
    return `article-${address.article}`;
  }

  if (
    type === "item" &&
    address.article !== null &&
    address.paragraph !== null
  ) {
    return `article-${address.article}-paragraph-${address.paragraph}`;
  }

  if (type === "item" && address.article !== null) {
    return `article-${address.article}`;
  }

  return null;
}

function levelFor(type: ClauseType, address: ClauseAddress): number {
  if (type === "heading") {
    return 0;
  }

  if (type === "article") {
    return 1;
  }

  if (type === "paragraph") {
    return 2;
  }

  if (type === "item") {
    return address.paragraph !== null ? 3 : 2;
  }

  return address.article === null ? 1 : 2;
}

export function segmentClauses(rawText: string): ClauseSegment[] {
  const normalized = preprocess(rawText);
  const lines = normalized.split("\n");
  const segments: ClauseSegment[] = [];

  let currentArticle: number | null = null;
  let currentParagraph: number | null = null;
  let currentItem: number | null = null;
  let order = 0;
  let charOffset = 0;
  let pending: PendingSegment | null = null;

  const flush = (endOffset: number) => {
    if (!pending) {
      return;
    }

    const text = pending.lines.join("\n").trimEnd();
    if (text.trim().length === 0) {
      pending = null;
      return;
    }

    const id = createId(pending.type, order, pending.address);
    segments.push({
      id,
      type: pending.type,
      label: pending.label,
      text,
      normalizedText: preprocess(text),
      level: levelFor(pending.type, pending.address),
      parentId: parentIdFor(pending.type, pending.address),
      path: createPath(pending.type, order, pending.address),
      order,
      sourceRange: { start: pending.startOffset, end: endOffset },
      address: pending.address,
      childIds: [],
    });

    order += 1;
    pending = null;
  };

  const startPending = (
    type: ClauseType,
    label: string,
    line: string,
    address: ClauseAddress
  ) => {
    pending = {
      type,
      label,
      startOffset: charOffset,
      lines: [line],
      address,
    };
  };

  for (const line of lines) {
    const kind = classifyLine(line);

    if (kind.kind === "blank") {
      if (pending) {
        (pending as PendingSegment).lines.push(line);
      }
      charOffset += line.length + 1;
      continue;
    }

    if (kind.kind === "article") {
      flush(charOffset);
      currentArticle = kind.number;
      currentParagraph = null;
      currentItem = null;
      startPending("article", kind.label, line, {
        article: currentArticle,
        paragraph: null,
        item: null,
      });
    } else if (kind.kind === "paragraph") {
      flush(charOffset);
      currentParagraph = kind.number;
      currentItem = null;
      startPending("paragraph", kind.label, line, {
        article: currentArticle,
        paragraph: currentParagraph,
        item: null,
      });
    } else if (kind.kind === "item") {
      flush(charOffset);
      currentItem = kind.number;
      startPending("item", kind.label, line, {
        article: currentArticle,
        paragraph: currentParagraph,
        item: currentItem,
      });
    } else if (kind.kind === "heading") {
      flush(charOffset);
      startPending("heading", kind.label, line, {
        article: null,
        paragraph: null,
        item: null,
      });
    } else if (!pending) {
      startPending("block", line.trim().slice(0, 24), line, {
        article: currentArticle,
        paragraph: currentParagraph,
        item: null,
      });
    } else {
      (pending as PendingSegment).lines.push(line);
    }

    charOffset += line.length + 1;
  }

  flush(charOffset);

  const byId = new Map(segments.map((segment) => [segment.id, segment]));
  for (const segment of segments) {
    if (!segment.parentId) {
      continue;
    }

    const parent = byId.get(segment.parentId);
    if (parent) {
      parent.childIds.push(segment.id);
    }
  }

  return segments;
}
