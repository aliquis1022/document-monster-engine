import type { ParsedDocument } from "@/types";
import { buildGraph } from "./buildGraph";
import { extractReferences } from "./extractReferences";
import { extractTextFromFile } from "./extractText";
import { segmentClauses } from "./segmentClauses";

export async function parseDocument(file: File): Promise<ParsedDocument> {
  const extracted = await extractTextFromFile(file);
  const clauses = segmentClauses(extracted.text);
  const references = extractReferences(clauses);
  const graph = buildGraph(clauses, references);

  return {
    fileName: file.name,
    fileSize: file.size,
    fileType: extracted.fileType,
    rawText: extracted.text,
    clauses,
    references,
    graph,
    warnings: extracted.warnings,
    parsedAt: Date.now(),
  };
}
