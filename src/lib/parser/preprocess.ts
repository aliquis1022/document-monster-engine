/**
 * Text preprocessing: normalize whitespace and character widths
 * before clause segmentation.
 */

/** Convert full-width ASCII characters to half-width. */
function normalizeWidth(text: string): string {
  // Full-width digits and ASCII letters → half-width
  return text.replace(/[\uFF01-\uFF5E]/g, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) - 0xfee0)
  );
}

/** Normalize line endings to \n, strip trailing whitespace per line. */
function normalizeLineEndings(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n")
    .map((line) => line.trimEnd())
    .join("\n");
}

/** Collapse runs of blank lines to at most two. */
function collapseBlankLines(text: string): string {
  return text.replace(/\n{3,}/g, "\n\n");
}

/**
 * Run all preprocessing steps.
 * Returns the normalized text suitable for segmentation.
 */
export function preprocess(raw: string): string {
  let text = normalizeLineEndings(raw);
  text = normalizeWidth(text);
  text = collapseBlankLines(text);
  return text.trim();
}
