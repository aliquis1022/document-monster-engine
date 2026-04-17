"use client";

import type { ClauseGraph, ClauseSegment } from "@/types";

interface ClauseListProps {
  clauses: ClauseSegment[];
  graph: ClauseGraph;
  selectedId: string | null;
  onSelect: (id: string) => void;
}

const TYPE_LABEL: Record<string, string> = {
  heading: "Heading",
  article: "Article",
  paragraph: "Paragraph",
  item: "Item",
  block: "Block",
};

const TYPE_BADGE: Record<string, string> = {
  heading: "bg-violet-950 text-violet-200 border-violet-800",
  article: "bg-sky-950 text-sky-200 border-sky-800",
  paragraph: "bg-emerald-950 text-emerald-200 border-emerald-800",
  item: "bg-amber-950 text-amber-200 border-amber-800",
  block: "bg-slate-800 text-slate-300 border-slate-700",
};

export function ClauseList({
  clauses,
  graph,
  selectedId,
  onSelect,
}: ClauseListProps) {
  const graphNodes = new Map(graph.nodes.map((node) => [node.clauseId, node]));

  return (
    <div className="flex h-full flex-col gap-1 overflow-y-auto p-2">
      {clauses.map((clause) => {
        const node = graphNodes.get(clause.id);
        const indent = clause.level <= 1 ? "" : clause.level === 2 ? "ml-3" : "ml-6";

        return (
          <button
            key={clause.id}
            onClick={() => onSelect(clause.id)}
            className={[
              "w-full rounded-xl border px-3 py-3 text-left transition-colors",
              indent,
              selectedId === clause.id
                ? "border-emerald-500 bg-emerald-500/10"
                : "border-slate-800 bg-slate-950/60 hover:border-slate-700 hover:bg-slate-900",
            ].join(" ")}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={[
                  "rounded-md border px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide",
                  TYPE_BADGE[clause.type],
                ].join(" ")}
              >
                {TYPE_LABEL[clause.type]}
              </span>
              <span className="text-[11px] text-slate-500">
                {node ? `${node.outgoingCount} out / ${node.incomingCount} in` : "0 refs"}
              </span>
            </div>
            <div className="mt-2 text-sm font-semibold text-slate-100">
              {clause.label || `Clause ${clause.order + 1}`}
            </div>
            <div className="mt-1 line-clamp-2 text-xs leading-5 text-slate-400">
              {clause.text}
            </div>
          </button>
        );
      })}
    </div>
  );
}
