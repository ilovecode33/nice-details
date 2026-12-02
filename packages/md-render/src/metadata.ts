import { stripHighlightSyntax } from "./highlight";
import { slugify } from "./sanitize";
import type { MarkdownHeading, MarkdownSummary } from "./types";

/** Counts words in the rendered text, ignoring markup noise. */
export function countWords(markdown: string): number {
  return stripHighlightSyntax(markdown)
    .replace(/`{1,3}[^`]*`{1,3}/g, " ")
    .replace(/[#>*_~[\]()!-]/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;
}

/** Trims plain text on a word boundary when it exceeds `limit` characters. */
export function truncateExcerpt(text: string, limit = 180): string {
  if (text.length <= limit) return text;
  const cut = text.slice(0, limit);
  const boundary = cut.lastIndexOf(" ");
  const trimmed = boundary > 0 ? cut.slice(0, boundary) : cut;
  return `${trimmed.trimEnd()}…`;
}

/** Extracts the first level-1 Markdown heading, falling back to `fallback`. */
export function extractDocumentTitle(source: string, fallback = ""): string {
  return /^#\s+(.+)$/m.exec(source)?.[1]?.trim() ?? fallback;
}

/** Computes estimated reading time and the plain first-paragraph excerpt. */
export function deriveReadingMinutesAndExcerpt(source: string): {
  readingMinutes: number;
  firstParagraph: string;
} {
  const cleanSource = stripHighlightSyntax(source);
  const plain = cleanSource
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)]\([^)]*\)/g, "$1")
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, "")
    .replace(/[*_`~]/g, "");

  const firstParagraph =
    cleanSource
      .split(/\n{2,}/)
      .map((block) => block.trim())
      .find((block) => block && !block.startsWith("#") && !block.startsWith("```")) ?? "";

  return {
    readingMinutes: Math.max(1, Math.ceil(countWords(plain) / 200)),
    firstParagraph: firstParagraph
      .replace(/[*_`#>[\]]/g, "")
      .slice(0, 240)
      .trim(),
  };
}

/**
 * Derives lightweight article metadata without building HTML — suitable for
 * list endpoints and Workers returning post summaries.
 */
export function summarizeMarkdown(
  source: string,
  { fallbackTitle = "", maxExcerpt = 180 }: { fallbackTitle?: string; maxExcerpt?: number } = {},
): MarkdownSummary {
  const { readingMinutes, firstParagraph } = deriveReadingMinutesAndExcerpt(source);
  return {
    title: extractDocumentTitle(source, fallbackTitle),
    readingMinutes,
    excerpt: truncateExcerpt(firstParagraph, maxExcerpt),
  };
}

/** Collects level 2–6 headings with deduplicated anchor slugs matching rendered HTML. */
export function collectHeadings(source: string): MarkdownHeading[] {
  const headings: MarkdownHeading[] = [];
  const used = new Map<string, number>();
  const pattern = /^(#{2,6})\s+(.+?)\s*#*\s*$/gm;
  for (const match of source.matchAll(pattern)) {
    const level = match[1].length;
    const text = stripHighlightSyntax(match[2]).replace(/[*_`]/g, "").trim();
    const base = slugify(text) || `section-${headings.length + 1}`;
    const seen = used.get(base) ?? 0;
    used.set(base, seen + 1);
    headings.push({ level, text, id: seen === 0 ? base : `${base}-${seen}` });
  }
  return headings;
}
