"use client";

import { useCallback, useRef, useState } from "react";

interface FileDropzoneProps {
  onFile: (file: File) => Promise<void> | void;
}

const ACCEPTED = [".txt", ".md", ".pdf"];

function isAccepted(file: File): boolean {
  return ACCEPTED.some((ext) => file.name.toLowerCase().endsWith(ext));
}

export function FileDropzone({ onFile }: FileDropzoneProps) {
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    async (file: File) => {
      setError(null);

      if (!isAccepted(file)) {
        setError(`Supported formats: ${ACCEPTED.join(", ")}`);
        return;
      }

      try {
        await onFile(file);
      } catch (caughtError) {
        setError(
          caughtError instanceof Error
            ? caughtError.message
            : "Failed to read the selected file."
        );
      }
    },
    [onFile]
  );

  const onDrop = useCallback(
    async (event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      setDragging(false);
      const file = event.dataTransfer.files[0];
      if (file) {
        await handleFile(file);
      }
    },
    [handleFile]
  );

  const onInputChange = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (file) {
        await handleFile(file);
      }
      event.target.value = "";
    },
    [handleFile]
  );

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          inputRef.current?.click();
        }
      }}
      className={[
        "cursor-pointer rounded-2xl border-2 border-dashed p-12 text-center transition-colors",
        dragging
          ? "border-emerald-400 bg-emerald-950/40"
          : "border-slate-600 bg-slate-900/60 hover:border-slate-400",
      ].join(" ")}
      role="button"
      tabIndex={0}
      aria-label="Drop a contract, policy, or text-based PDF"
    >
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED.join(",")}
        className="hidden"
        onChange={onInputChange}
      />
      <div className="text-4xl">[+]</div>
      <p className="mt-4 text-lg font-semibold text-slate-100">
        Drop a local document
      </p>
      <p className="mt-2 text-sm text-slate-400">
        Supports text, markdown, and text-based PDF files
      </p>
      <p className="mt-3 text-xs text-slate-500">
        Phase 3 PDF support excludes scanned or OCR-only PDFs
      </p>
      {error ? (
        <p className="mt-4 rounded-lg border border-rose-900/70 bg-rose-950/40 px-3 py-2 text-sm text-rose-300">
          {error}
        </p>
      ) : null}
    </div>
  );
}
