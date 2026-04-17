export type ClauseType =
  | "heading"
  | "article"
  | "paragraph"
  | "item"
  | "block";

export type ReferenceType =
  | "article"
  | "article-paragraph"
  | "article-paragraph-item"
  | "article-item"
  | "paragraph"
  | "item";

export type MonsterRole =
  | "core"
  | "spine"
  | "limb"
  | "eye"
  | "scar";

export interface ClauseAddress {
  article: number | null;
  paragraph: number | null;
  item: number | null;
}

export interface ClauseSegment {
  id: string;
  type: ClauseType;
  label: string;
  text: string;
  normalizedText: string;
  level: number;
  parentId: string | null;
  path: string;
  order: number;
  sourceRange: { start: number; end: number };
  address: ClauseAddress;
  childIds: string[];
}

export interface ClauseReference {
  id: string;
  sourceId: string;
  targetId: string | null;
  rawText: string;
  normalizedTarget: string;
  type: ReferenceType;
  isDangling: boolean;
}

export interface ClauseGraphNode {
  clauseId: string;
  importance: number;
  incomingCount: number;
  outgoingCount: number;
  childCount: number;
  role: MonsterRole;
}

export interface ClauseGraph {
  nodes: ClauseGraphNode[];
  edges: ClauseReference[];
  maxImportance: number;
}
