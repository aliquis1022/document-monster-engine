"use client";

import type { ClauseGraph, ClauseReference, ClauseSegment } from "@/types";

interface ClauseDetailPanelProps {
  clause: ClauseSegment | null;
  clauses: ClauseSegment[];
  graph: ClauseGraph;
  references: ClauseReference[];
  onSelect: (id: string) => void;
}

const TYPE_LABEL: Record<string, string> = {
  heading: "Heading",
  article: "Article",
  paragraph: "Paragraph",
  item: "Item",
  block: "Block",
};

export function ClauseDetailPanel({
  clause,
  clauses,
  graph,
  references,
  onSelect,
}: ClauseDetailPanelProps) {
  if (!clause) {
    return (
      <div className="flex h-full items-center justify-center px-6 text-center text-sm text-slate-500">
        Select a clause to inspect its structure and explicit references.
      </div>
    );
  }

  const byId = new Map(clauses.map((entry) => [entry.id, entry]));
  const graphNode = graph.nodes.find((node) => node.clauseId === clause.id);
  const parent = clause.parentId ? byId.get(clause.parentId) ?? null : null;
  const children = clause.childIds
    .map((childId) => byId.get(childId) ?? null)
    .filter((child): child is ClauseSegment => child !== null);

  const outgoing = references.filter((reference) => reference.sourceId === clause.id);
  const incoming = references.filter((reference) => reference.targetId === clause.id);

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-4 text-sm">
      <section className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
        <div className="text-[11px] uppercase tracking-[0.2em] text-slate-500">
          {clause.id}
        </div>
        <h2 className="mt-2 text-lg font-semibold text-white">
          {clause.label || `Clause ${clause.order + 1}`}
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
          <MetaRow label="Type" value={TYPE_LABEL[clause.type]} />
          <MetaRow label="Path" value={clause.path} />
          <MetaRow label="Level" value={String(clause.level)} />
          <MetaRow label="Role" value={graphNode?.role ?? "limb"} />
          <MetaRow label="Outgoing" value={String(outgoing.length)} />
          <MetaRow label="Incoming" value={String(incoming.length)} />
        </div>
      </section>

      {parent ? (
        <ReferenceCard
          title="Parent"
          rows={[
            {
              id: parent.id,
              text: parent.label || parent.id,
            },
          ]}
          onSelect={onSelect}
        />
      ) : null}

      {children.length > 0 ? (
        <ReferenceCard
          title={`Children (${children.length})`}
          rows={children.map((child) => ({
            id: child.id,
            text: child.label || child.id,
          }))}
          onSelect={onSelect}
        />
      ) : null}

      <ReferenceCard
        title={`Outgoing references (${outgoing.length})`}
        rows={outgoing.map((reference) => ({
          id: reference.targetId,
          text: `${reference.rawText} → ${
            reference.targetId ? reference.normalizedTarget : "unresolved"
          }`,
          danger: reference.isDangling,
        }))}
        onSelect={onSelect}
      />

      <ReferenceCard
        title={`Incoming references (${incoming.length})`}
        rows={incoming.map((reference) => ({
          id: reference.sourceId,
          text: `${reference.rawText} ← ${reference.sourceId}`,
        }))}
        onSelect={onSelect}
      />

      <section className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
        <h3 className="text-xs uppercase tracking-[0.2em] text-slate-400">Text</h3>
        <pre className="mt-3 whitespace-pre-wrap text-xs leading-6 text-slate-300">
          {clause.text}
        </pre>
      </section>
    </div>
  );
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-2">
      <div className="text-[11px] uppercase tracking-wide text-slate-500">{label}</div>
      <div className="mt-1 font-mono text-slate-200">{value}</div>
    </div>
  );
}

function ReferenceCard({
  title,
  rows,
  onSelect,
}: {
  title: string;
  rows: Array<{ id: string | null | undefined; text: string; danger?: boolean }>;
  onSelect: (id: string) => void;
}) {
  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
      <h3 className="text-xs uppercase tracking-[0.2em] text-slate-400">{title}</h3>
      <div className="mt-3 space-y-2">
        {rows.length === 0 ? (
          <div className="text-xs text-slate-500">None</div>
        ) : (
          rows.map((row, index) =>
            row.id ? (
              <button
                key={`${row.id}-${index}`}
                onClick={() => onSelect(row.id!)}
                className={[
                  "w-full rounded-xl border px-3 py-2 text-left text-xs transition-colors",
                  row.danger
                    ? "border-rose-900/70 bg-rose-950/30 text-rose-200"
                    : "border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700",
                ].join(" ")}
              >
                {row.text}
              </button>
            ) : (
              <div
                key={`${row.text}-${index}`}
                className="rounded-xl border border-rose-900/70 bg-rose-950/30 px-3 py-2 text-xs text-rose-200"
              >
                {row.text}
              </div>
            )
          )
        )}
      </div>
    </section>
  );
}
