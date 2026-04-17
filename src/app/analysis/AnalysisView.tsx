"use client";

import { useEffect, useState } from "react";
import { ClauseGraph } from "@/components/graph/ClauseGraph";
import { MonsterView } from "@/components/monster/MonsterView";
import { ClauseDetailPanel } from "@/components/panel/ClauseDetailPanel";
import { ClauseList } from "@/components/panel/ClauseList";
import type { ParsedDocument } from "@/types";

interface AnalysisViewProps {
  doc: ParsedDocument;
  onReset: () => void;
}

type CenterTab = "structure" | "graph" | "monster" | "raw";

export function AnalysisView({ doc, onReset }: AnalysisViewProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tab, setTab] = useState<CenterTab>("structure");

  useEffect(() => {
    if (!selectedId && doc.clauses.length > 0) {
      setSelectedId(doc.clauses[0].id);
    }
  }, [doc.clauses, selectedId]);

  const selected = doc.clauses.find((clause) => clause.id === selectedId) ?? null;
  const danglingCount = doc.references.filter((reference) => reference.isDangling).length;

  return (
    <div className="flex h-screen flex-col bg-slate-950 text-slate-100">
      <header className="flex flex-wrap items-center gap-4 border-b border-slate-800 bg-slate-900 px-4 py-3">
        <button
          onClick={onReset}
          className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-300 transition-colors hover:border-slate-500 hover:text-white"
        >
          Back
        </button>
        <div className="min-w-0 flex-1">
          <div className="truncate text-base font-semibold text-white">{doc.fileName}</div>
          <div className="mt-1 flex flex-wrap gap-3 text-xs text-slate-400">
            <span>{doc.fileType}</span>
            <span>{(doc.fileSize / 1024).toFixed(1)} KB</span>
            <span>{doc.clauses.length} clauses</span>
            <span>{doc.references.length} references</span>
            <span>{danglingCount} dangling</span>
          </div>
        </div>
        {doc.warnings.length > 0 ? (
          <div className="rounded-xl border border-amber-900/70 bg-amber-950/40 px-3 py-2 text-xs text-amber-200">
            {doc.warnings[0]}
          </div>
        ) : null}
      </header>

      <div className="flex min-h-0 flex-1">
        <aside className="w-80 shrink-0 border-r border-slate-800 bg-slate-900">
          <div className="border-b border-slate-800 px-4 py-3 text-xs uppercase tracking-[0.2em] text-slate-400">
            Clauses
          </div>
          <div className="h-[calc(100%-49px)]">
            <ClauseList
              clauses={doc.clauses}
              graph={doc.graph}
              selectedId={selectedId}
              onSelect={setSelectedId}
            />
          </div>
        </aside>

        <main className="flex min-w-0 flex-1 flex-col border-r border-slate-800">
          <div className="flex flex-wrap border-b border-slate-800 bg-slate-900 px-2 py-2">
            {(["structure", "graph", "monster", "raw"] as CenterTab[]).map((nextTab) => (
              <button
                key={nextTab}
                onClick={() => setTab(nextTab)}
                className={[
                  "rounded-xl px-3 py-2 text-sm capitalize transition-colors",
                  tab === nextTab
                    ? "bg-emerald-500/15 text-emerald-300"
                    : "text-slate-400 hover:text-slate-200",
                ].join(" ")}
              >
                {nextTab}
              </button>
            ))}
          </div>

          <div className="min-h-0 flex-1 overflow-hidden p-4">
            {tab === "raw" ? (
              <pre className="h-full overflow-auto rounded-2xl border border-slate-800 bg-slate-950/70 p-4 text-xs leading-6 text-slate-300">
                {doc.rawText}
              </pre>
            ) : null}

            {tab === "structure" ? (
              <div className="h-full overflow-auto rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
                <div className="space-y-3">
                  {doc.clauses.map((clause) => (
                    <button
                      key={clause.id}
                      onClick={() => setSelectedId(clause.id)}
                      className={[
                        "block w-full rounded-2xl border px-4 py-3 text-left transition-colors",
                        selectedId === clause.id
                          ? "border-emerald-500 bg-emerald-500/10"
                          : "border-slate-800 bg-slate-900/60 hover:border-slate-700",
                        clause.level === 2
                          ? "ml-5 w-[calc(100%-1.25rem)]"
                          : clause.level >= 3
                          ? "ml-10 w-[calc(100%-2.5rem)]"
                          : "",
                      ].join(" ")}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-semibold text-slate-100">
                          {clause.label || clause.id}
                        </span>
                        <span className="text-xs text-slate-500">{clause.path}</span>
                      </div>
                      <p className="mt-2 text-sm leading-6 text-slate-400">
                        {clause.text}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {tab === "graph" ? (
              <ClauseGraph
                clauses={doc.clauses}
                graph={doc.graph}
                selectedId={selectedId}
                onSelect={setSelectedId}
              />
            ) : null}

            {tab === "monster" ? (
              <MonsterView
                doc={doc}
                selectedId={selectedId}
                onSelect={setSelectedId}
              />
            ) : null}
          </div>
        </main>

        <aside className="w-[24rem] shrink-0 bg-slate-900">
          <div className="border-b border-slate-800 px-4 py-3 text-xs uppercase tracking-[0.2em] text-slate-400">
            Detail
          </div>
          <div className="h-[calc(100%-49px)]">
            <ClauseDetailPanel
              clause={selected}
              clauses={doc.clauses}
              graph={doc.graph}
              references={doc.references}
              onSelect={setSelectedId}
            />
          </div>
        </aside>
      </div>
    </div>
  );
}
