"use client";

import { useCallback, useState } from "react";
import { AnalysisView } from "./analysis/AnalysisView";
import { FileDropzone } from "@/components/ui/FileDropzone";
import { parseDocument } from "@/lib/parser/parseDocument";
import type { ParsedDocument } from "@/types";

export default function HomePage() {
  const [doc, setDoc] = useState<ParsedDocument | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = useCallback(async (file: File) => {
    setProcessing(true);
    setError(null);

    try {
      const parsed = await parseDocument(file);
      setDoc(parsed);
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Failed to parse the selected file."
      );
    } finally {
      setProcessing(false);
    }
  }, []);

  const handleReset = useCallback(() => {
    setDoc(null);
    setError(null);
  }, []);

  if (doc) {
    return <AnalysisView doc={doc} onReset={handleReset} />;
  }

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-12 text-slate-100">
      <div className="mx-auto flex min-h-[80vh] max-w-5xl flex-col justify-center gap-12">
        <section className="space-y-5">
          <p className="text-sm uppercase tracking-[0.25em] text-emerald-300">
            Phase 3 Workspace
          </p>
          <div className="space-y-3">
            <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-white sm:text-5xl">
              Document Monster Engine
            </h1>
            <p className="max-w-2xl text-base leading-7 text-slate-400">
              Upload a local text file or a text-based PDF to extract explicit
              clause references, build a clause graph, and render a first real
              monster view from document structure.
            </p>
          </div>
        </section>

        <section className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-6 shadow-2xl shadow-slate-950/30">
            {processing ? (
              <div className="flex min-h-[280px] flex-col items-center justify-center rounded-2xl border border-slate-800 bg-slate-950/60 text-center">
                <div className="text-2xl text-emerald-300">Parsing…</div>
                <p className="mt-3 max-w-md text-sm text-slate-400">
                  Building clauses, references, graph nodes, and the structure-driven
                  monster view.
                </p>
              </div>
            ) : (
              <FileDropzone onFile={handleFile} />
            )}

            {error ? (
              <div className="mt-4 rounded-xl border border-rose-900/70 bg-rose-950/40 px-4 py-3 text-sm text-rose-300">
                {error}
              </div>
            ) : null}
          </div>

          <div className="grid gap-4">
            <StatCard
              title="Local PDF support"
              body="Uses a browser-side parser for selectable-text PDFs only. Scanned PDFs are rejected with a clear message."
            />
            <StatCard
              title="Explicit references"
              body="Extracts references like 第3条 and 第3条第2項, then links them to real clause targets when possible."
            />
            <StatCard
              title="Graph + monster"
              body="The graph and monster are both driven from the same real clause/reference structure instead of placeholder UI state."
            />
          </div>
        </section>
      </div>
    </main>
  );
}

function StatCard({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/55 p-5">
      <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-300">
        {title}
      </h2>
      <p className="mt-3 text-sm leading-6 text-slate-400">{body}</p>
    </div>
  );
}
