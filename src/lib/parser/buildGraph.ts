import type {
  ClauseGraph,
  ClauseGraphNode,
  ClauseReference,
  ClauseSegment,
  MonsterRole,
} from "@/types";

function calculateImportance(
  clause: ClauseSegment,
  incomingCount: number,
  outgoingCount: number
): number {
  const baseByType = {
    heading: 1,
    article: 6,
    paragraph: 4,
    item: 2,
    block: 3,
  } as const;

  return (
    baseByType[clause.type] +
    incomingCount * 3 +
    outgoingCount * 2 +
    clause.childIds.length +
    (clause.level === 1 ? 2 : 0)
  );
}

function pickRole(
  clause: ClauseSegment,
  incomingCount: number,
  outgoingCount: number,
  hasDanglingRef: boolean,
  maxImportance: number,
  importance: number
): MonsterRole {
  if (hasDanglingRef) {
    return "scar";
  }

  if (importance >= Math.max(6, Math.floor(maxImportance * 0.8))) {
    return "core";
  }

  if (clause.childIds.length > 0) {
    return "spine";
  }

  if (incomingCount + outgoingCount >= 2) {
    return "eye";
  }

  return "limb";
}

export function buildGraph(
  clauses: ClauseSegment[],
  references: ClauseReference[]
): ClauseGraph {
  const incoming = new Map<string, number>();
  const outgoing = new Map<string, number>();
  const danglingSources = new Set<string>();

  for (const clause of clauses) {
    incoming.set(clause.id, 0);
    outgoing.set(clause.id, 0);
  }

  for (const reference of references) {
    outgoing.set(reference.sourceId, (outgoing.get(reference.sourceId) ?? 0) + 1);
    if (reference.targetId) {
      incoming.set(reference.targetId, (incoming.get(reference.targetId) ?? 0) + 1);
    }
    if (reference.isDangling) {
      danglingSources.add(reference.sourceId);
    }
  }

  const rawImportance = new Map<string, number>();
  for (const clause of clauses) {
    rawImportance.set(
      clause.id,
      calculateImportance(
        clause,
        incoming.get(clause.id) ?? 0,
        outgoing.get(clause.id) ?? 0
      )
    );
  }

  const maxImportance = Math.max(1, ...rawImportance.values());

  const nodes: ClauseGraphNode[] = clauses.map((clause) => {
    const importance = rawImportance.get(clause.id) ?? 1;
    return {
      clauseId: clause.id,
      importance,
      incomingCount: incoming.get(clause.id) ?? 0,
      outgoingCount: outgoing.get(clause.id) ?? 0,
      childCount: clause.childIds.length,
      role: pickRole(
        clause,
        incoming.get(clause.id) ?? 0,
        outgoing.get(clause.id) ?? 0,
        danglingSources.has(clause.id),
        maxImportance,
        importance
      ),
    };
  });

  return {
    nodes,
    edges: references,
    maxImportance,
  };
}
