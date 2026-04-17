import type { ClauseGraph, ClauseReference, ClauseSegment } from "./clause";

export interface ParsedDocument {
  fileName: string;
  fileSize: number;
  fileType: "text" | "markdown" | "pdf";
  rawText: string;
  clauses: ClauseSegment[];
  references: ClauseReference[];
  graph: ClauseGraph;
  warnings: string[];
  parsedAt: number;
}
