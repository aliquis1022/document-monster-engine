"use client";

import type { ParsedDocument } from "@/types";

interface MonsterViewProps {
  doc: ParsedDocument;
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export function MonsterView({ doc, selectedId, onSelect }: MonsterViewProps) {
  const articleCount = doc.clauses.filter((clause) => clause.type === "article").length;
  const paragraphCount = doc.clauses.filter((clause) => clause.type === "paragraph").length;
  const itemCount = doc.clauses.filter((clause) => clause.type === "item").length;
  const danglingCount = doc.references.filter((reference) => reference.isDangling).length;
  const eyes = Math.max(1, Math.min(6, Math.ceil(doc.references.length / 2)));
  const limbs = Math.max(2, Math.min(8, Math.ceil(articleCount / 2)));
  const spineSegments = Math.max(3, Math.min(9, articleCount));
  const bodyWidth = 180 + articleCount * 12;
  const bodyHeight = 170 + paragraphCount * 6;

  const highlightedNodes = doc.graph.nodes
    .slice()
    .sort((left, right) => right.importance - left.importance)
    .slice(0, 5);

  return (
    <div className="grid h-full gap-4 xl:grid-cols-[1.1fr_0.9fr]">
      <section className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
        <div className="mb-3 flex items-center justify-between text-xs uppercase tracking-[0.2em] text-slate-400">
          <span>Monster View v0</span>
          <span>{doc.fileType}</span>
        </div>
        <div className="flex min-h-[420px] items-center justify-center rounded-2xl border border-slate-800 bg-[radial-gradient(circle_at_top,#0f766e22,transparent_55%),linear-gradient(180deg,#020617,#0f172a)]">
          <svg width="440" height="380" viewBox="0 0 440 380" className="max-w-full">
            <ellipse
              cx="220"
              cy="215"
              rx={bodyWidth / 2}
              ry={bodyHeight / 2}
              fill="#0f172a"
              stroke="#34d399"
              strokeWidth="3"
            />
            {Array.from({ length: spineSegments }).map((_, index) => (
              <circle
                key={`spine-${index}`}
                cx="220"
                cy={100 + index * (180 / Math.max(1, spineSegments - 1))}
                r={7 + (index % 2)}
                fill="#60a5fa"
              />
            ))}
            {Array.from({ length: eyes }).map((_, index) => {
              const angle = -0.7 + index * (1.4 / Math.max(1, eyes - 1));
              const x = 220 + Math.sin(angle) * 70;
              const y = 155 + Math.cos(angle) * 20;
              return (
                <g key={`eye-${index}`}>
                  <circle cx={x} cy={y} r="13" fill="#f8fafc" />
                  <circle cx={x} cy={y} r="6" fill="#f472b6" />
                </g>
              );
            })}
            {Array.from({ length: limbs }).map((_, index) => {
              const side = index % 2 === 0 ? -1 : 1;
              const offset = Math.floor(index / 2);
              const startY = 185 + offset * 36;
              const endX = 220 + side * (130 + offset * 8);
              const endY = 160 + offset * 34;
              return (
                <path
                  key={`limb-${index}`}
                  d={`M 220 ${startY} Q ${220 + side * 70} ${startY + 10}, ${endX} ${endY}`}
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
              );
            })}
            {Array.from({ length: danglingCount }).map((_, index) => (
              <line
                key={`scar-${index}`}
                x1={150 + ((index * 29) % 140)}
                y1={165 + ((index * 19) % 110)}
                x2={175 + ((index * 29) % 140)}
                y2={180 + ((index * 19) % 110)}
                stroke="#f87171"
                strokeWidth="4"
                strokeLinecap="round"
              />
            ))}
            <path
              d="M 165 265 Q 220 305, 275 265"
              fill="none"
              stroke="#34d399"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </section>

      <section className="grid gap-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Stat title="Articles" value={articleCount} />
          <Stat title="Paragraphs" value={paragraphCount} />
          <Stat title="Items" value={itemCount} />
          <Stat title="Dangling refs" value={danglingCount} tone="rose" />
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
          <h3 className="text-xs uppercase tracking-[0.2em] text-slate-400">
            Anatomy Drivers
          </h3>
          <div className="mt-3 space-y-2">
            {highlightedNodes.map((node) => (
              <button
                key={node.clauseId}
                onClick={() => onSelect(node.clauseId)}
                className={[
                  "flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left transition-colors",
                  selectedId === node.clauseId
                    ? "border-emerald-500 bg-emerald-500/10"
                    : "border-slate-800 bg-slate-900/70 hover:border-slate-700",
                ].join(" ")}
              >
                <span className="text-sm text-slate-200">{node.clauseId}</span>
                <span className="text-xs uppercase tracking-wide text-slate-500">
                  {node.role} / {node.importance}
                </span>
              </button>
            ))}
          </div>
          <div className="mt-4 space-y-2 border-t border-slate-800 pt-4 text-xs leading-5 text-slate-400">
            <p>Body size: article count + paragraph count.</p>
            <p>Eyes: total explicit references.</p>
            <p>Limbs: article count.</p>
            <p>Scars: dangling references.</p>
            <p>Highlighted drivers: highest structural importance scores.</p>
          </div>
        </div>
      </section>
    </div>
  );
}

function Stat({
  title,
  value,
  tone = "slate",
}: {
  title: string;
  value: number;
  tone?: "slate" | "rose";
}) {
  return (
    <div
      className={[
        "rounded-2xl border p-4",
        tone === "rose"
          ? "border-rose-900/70 bg-rose-950/30"
          : "border-slate-800 bg-slate-950/70",
      ].join(" ")}
    >
      <div className="text-xs uppercase tracking-[0.2em] text-slate-400">{title}</div>
      <div className="mt-2 text-3xl font-semibold text-white">{value}</div>
    </div>
  );
}
