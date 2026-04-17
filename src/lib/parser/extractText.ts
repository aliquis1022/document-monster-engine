import type {
  TextItem,
  TextMarkedContent,
} from "pdfjs-dist/types/src/display/api";

type TextExtractionResult = {
  text: string;
  fileType: "text" | "markdown" | "pdf";
  warnings: string[];
};

function getFileType(fileName: string): TextExtractionResult["fileType"] {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".md")) {
    return "markdown";
  }
  if (lower.endsWith(".pdf")) {
    return "pdf";
  }
  return "text";
}

async function extractPdfText(file: File): Promise<TextExtractionResult> {
  const pdfjs = await import("pdfjs-dist/webpack.mjs");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const loadingTask = pdfjs.getDocument({
    data: bytes,
    useSystemFonts: true,
    useWorkerFetch: true,
    isEvalSupported: false,
    stopAtErrors: false,
  });
  const document = await loadingTask.promise;

  try {
    const pageChunks: string[] = [];
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const page = await document.getPage(pageNumber);
      const content = await page.getTextContent();
      const text = content.items
        .map((item: TextItem | TextMarkedContent) => ("str" in item ? item.str : ""))
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();

      if (text.length > 0) {
        pageChunks.push(text);
      }
    }

    if (pageChunks.length === 0) {
      throw new Error(
        "This PDF does not contain selectable text. Phase 3 only supports text-based PDFs, not scanned/OCR PDFs."
      );
    }

    return {
      text: pageChunks.join("\n\n"),
      fileType: "pdf",
      warnings: [
        "PDF support is limited to text-based PDFs in this phase. Scanned/OCR PDFs are not supported yet.",
      ],
    };
  } finally {
    await document.destroy();
    await loadingTask.destroy();
  }
}

export async function extractTextFromFile(file: File): Promise<TextExtractionResult> {
  const fileType = getFileType(file.name);

  if (fileType === "pdf") {
    return extractPdfText(file);
  }

  return {
    text: await file.text(),
    fileType,
    warnings: [],
  };
}
