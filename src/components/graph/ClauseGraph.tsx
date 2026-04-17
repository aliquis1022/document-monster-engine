"use client";

import type { ClauseGraph, ClauseSegment } from "@/types";

interface ClauseGraphProps {
  clauses: ClauseSegment[];
  graph: ClauseGraph;
  selectedId: string | null;
  onSelect: (id: string) => void;
}

type PositionedNode = {
  clause: ClauseSegment;
  x: number;
  y: number;
  size: number;
  color: string;
};

type DanglingAnchor = {
  x: number;
  y: number;
};

const ROLE_COLOR: Record<string, string> = {
  core: "#34d399",
  spine: "#60a5fa",
  limb: "#fbbf24",
  eye: "#f472b6",
  scar: "#f87171",
};

function buildLayout(clauses: ClauseSegment[], graph: ClauseGraph): PositionedNode[] {
  const articleSequence = Array.from(
    new Set(
      clauses
        .map((clause) => clause.address.article)
        .filter((article): article is number => article !== null)
    )
  );
  const articleIndex = new Map(articleSequence.map((article, index) => [article, index]));
  const levelCounts = new Map<string, number>();
  const graphNodes = new Map(graph.nodes.map((node) => [node.clauseId, node]));

  return clauses.map((clause) => {
    const column = clause.address.article !== null
      ? articleIndex.get(clause.address.article) ?? 0
      : 0;
    const stackKey = `${column}:${clause.level}`;
    const stackIndex = levelCounts.get(stackKey) ?? 0;
    levelCounts.set(stackKey, stackIndex + 1);

    const graphNode = graphNodes.get(clause.id);
    const normalizedImportance = graphNode
      ? graphNode.importance / graph.maxImportance
      : 0.2;

    return {
      clause,
      x: 120 + column * 180 + clause.level * 24,
      y: 90 + clause.level * 130 + stackIndex * 36,
      size: 18 + normalizedImportance * 28,
      color: ROLE_COLOR[graphNode?.role ?? "limb"],
    };
  });
}

export function ClauseGraph({
  clauses,
  graph,
  selectedId,
  onSelect,
}: ClauseGraphProps) {
  const layout = buildLayout(clauses, graph);
  const positions = new Map(layout.map((node) => [node.clause.id, node]));
  const danglingAnchors = new Map<string, DanglingAnchor>();
  let danglingIndex = 0;

  for (const edge of graph.edges) {
    if (edge.targetId) {
      continue;
    }

    const source = positions.get(edge.sourceId);
    if (!source) {
      continue;
    }

    const row = danglingIndex % 4;
    const column = Math.floor(danglingIndex / 4);
    danglingAnchors.set(edge.id, {
      x: source.x + 120 + column * 34,
      y: source.y - 36 + row * 24,
    });
    danglingIndex += 1;
  }

  const width = Math.max(960, ...layout.map((node) => node.x + 160));
  const height = Math.max(560, ...layout.map((node) => node.y + 120));

  return (
    <div className="h-full overflow-auto rounded-2xl border border-slate-800 bg-slate-950/70">
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-800 bg-slate-950/90 px-4 py-3 text-xs text-slate-400">
        <span>Clause/reference graph</span>
        <span>{graph.edges.length} edges</span>
      </div>
      <div className="relative min-h-[560px] min-w-[960px]" style={{ width, height }}>
        <svg className="absolute inset-0 h-full w-full">
          {graph.edges.map((edge) => {
            const source = positions.get(edge.sourceId);
            if (!source) {
              return null;
            }

            const target = edge.targetId
              ? positions.get(edge.targetId) ?? null
              : danglingAnchors.get(edge.id) ?? null;
            if (!target) {
              return null;
            }

            const isSelected =
              selectedId === edge.sourceId || selectedId === edge.targetId;
            const controlX = (source.x + target.x) / 2;

            return (
              <g key={edge.id}>
                <path
                  d={`M ${source.x} ${source.y} C ${controlX} ${source.y}, ${controlX} ${target.y}, ${target.x} ${target.y}`}
                  fill="none"
                  stroke={
                    edge.isDangling
                      ? "#f87171"
                      : isSelected
                      ? "#34d399"
                      : "#334155"
                  }
                  strokeDasharray={edge.isDangling ? "6 6" : undefined}
                  strokeOpacity={isSelected ? 0.95 : 0.65}
                  strokeWidth={isSelected ? 2.5 : 1.25}
                />
                {edge.isDangling ? (
                  <>
                    <circle
                      cx={target.x}
                      cy={target.y}
                      r="6"
                      fill="#020617"
                      stroke="#f87171"
                      strokeWidth="2"
                    />
                    <text
                      x={target.x + 10}
                      y={target.y + 4}
                      fill="#fca5a5"
                      fontSize="10"
                    >
                      unresolved
                    </text>
                  </>
                ) : null}
              </g>
            );
          })}
        </svg>

        {layout.map((node) => {
          const graphNode = graph.nodes.find((entry) => entry.clauseId === node.clause.id);
          const isSelected = selectedId === node.clause.id;

          return (
            <button
              key={node.clause.id}
              onClick={() => onSelect(node.clause.id)}
              className={[
                "absolute -translate-x-1/2 -translate-y-1/2 rounded-2xl border px-3 py-2 text-left shadow-lg transition-transform hover:scale-[1.02]",
                isSelected
                  ? "border-emerald-400 bg-slate-900"
                  : "border-slate-700 bg-slate-900/90",
              ].join(" ")}
              style={{
                left: node.x,
                top: node.y,
                minWidth: 120,
              }}
            >
              <div className="flex items-center gap-2">
                <span
                  className="block rounded-full"
                  style={{
                    width: node.size,
                    height: node.size,
                    backgroundColor: node.color,
                  }}
                />
                <div>
                  <div className="text-xs uppercase tracking-wide text-slate-400">
                    {node.clause.type}
                  </div>
                  <div className="max-w-[180px] truncate text-sm font-semibold text-slate-100">
                    {node.clause.label || node.clause.id}
                  </div>
                </div>
              </div>
              <div className="mt-2 text-[11px] text-slate-500">
                {graphNode ? `${graphNode.outgoingCount} out / ${graphNode.incomingCount} in` : ""}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
