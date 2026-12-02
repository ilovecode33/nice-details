import { Marked, type Tokens } from "marked";

export interface MarkdownHeading {
  /** Heading level, 2–6 (the document title is level 1). */
  level: number;
  text: string;
  /** Fragment id shared with the rendered heading. */
  id: string;
}

export interface MarkdownSummary {
  title: string;
  /** Estimated reading time in whole minutes, at 200 words per minute. */
  readingMinutes: number;
  /** First non-heading paragraph trimmed at a word boundary. */
  excerpt: string;
}

export interface MarkdownDocument {
  html: string;
  headings: MarkdownHeading[];
  /** Estimated reading time in whole minutes, at 200 words per minute. */
  readingMinutes: number;
  /** First paragraph as plain text, for lists and previews. */
  excerpt: string;
}

export interface MarkdownOptions {
  /**
   * Escape raw HTML instead of passing it through. Default true: article
   * sources are trusted, but escaping keeps the renderer safe when the source
   * comes from elsewhere.
   */
  escapeHtml?: boolean;
}

/** Schemes a link or image may use; anything else becomes `#`. */
const SAFE_SCHEME = /^(https?:|mailto:|tel:)/i;
const SAFE_RELATIVE = /^(\/|\.{1,2}\/|#|\?)/;

function safeUrl(url: string | null | undefined): string {
  const value = (url ?? "").trim();
  if (!value) return "#";
  if (SAFE_RELATIVE.test(value)) return value;
  return SAFE_SCHEME.test(value) ? value : "#";
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/** Lowercase, hyphenated, ASCII-only slug used for heading anchors. */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

/** Plain text of an inline token list, used for headings and excerpts. */
function inlineText(tokens: Tokens.Generic[] | undefined): string {
  if (!tokens) return "";
  return tokens
    .map((token) => {
      if ("tokens" in token && Array.isArray(token.tokens)) {
        return inlineText(token.tokens as Tokens.Generic[]);
      }
      return "text" in token && typeof token.text === "string" ? token.text : "";
    })
    .join("");
}

/** Counts words in the rendered text, ignoring markup noise. */
export function countWords(markdown: string): number {
  return markdown
    .replace(/`{1,3}[^`]*`{1,3}/g, " ")
    .replace(/[#>*_~[\]()!-]/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;
}

/**
 * Renders trusted article Markdown to HTML with `marked`. Raw HTML is escaped
 * and unsafe link/image schemes are dropped, so the output is safe to inject
 * into a readonly editor or an article body. Returns the rendered HTML only;
 * use `renderMarkdownDocument` for headings, reading time, and an excerpt.
 */
export function renderMarkdown(
  source: string,
  { escapeHtml: escape = true }: MarkdownOptions = {},
): string {
  const headings: MarkdownHeading[] = [];
  const used = new Map<string, number>();
  const marked = new Marked({ gfm: true, async: false });

  marked.use({
    renderer: {
      heading({ tokens, depth }: Tokens.Heading) {
        const text = inlineText(tokens as Tokens.Generic[]);
        const base = slugify(text) || `section-${headings.length + 1}`;
        const seen = used.get(base) ?? 0;
        used.set(base, seen + 1);
        const id = seen === 0 ? base : `${base}-${seen}`;
        if (depth > 1) headings.push({ level: depth, text, id });
        return `<h${depth} id="${escapeHtml(id)}">${this.parser.parseInline(tokens)}</h${depth}>\n`;
      },
      link({ href, title, tokens }: Tokens.Link) {
        const safe = escapeHtml(safeUrl(href));
        const label = this.parser.parseInline(tokens);
        const titleAttribute = title ? ` title="${escapeHtml(title)}"` : "";
        return `<a href="${safe}"${titleAttribute}>${label}</a>`;
      },
      image({ href, title, text }: Tokens.Image) {
        const safe = escapeHtml(safeUrl(href));
        const titleAttribute = title ? ` title="${escapeHtml(title)}"` : "";
        return `<img src="${safe}" alt="${escapeHtml(text)}"${titleAttribute}>`;
      },
      html({ text }: Tokens.HTML | Tokens.Tag) {
        return escape ? escapeHtml(text) : text;
      },
    },
  });

  return String(marked.parse(source)).trim();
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

function deriveReadingMinutesAndExcerpt(source: string): {
  readingMinutes: number;
  firstParagraph: string;
} {
  const plain = source
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)]\([^)]*\)/g, "$1")
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, "")
    .replace(/[*_`~]/g, "");

  const firstParagraph =
    source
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

/**
 * Renders Markdown and derives the article metadata a blog page needs: the
 * heading outline (for a table of contents), reading time, and the first
 * paragraph as an excerpt.
 */
export function renderMarkdownDocument(
  source: string,
  options?: MarkdownOptions,
): MarkdownDocument {
  const html = renderMarkdown(source, options);
  const { readingMinutes, firstParagraph } = deriveReadingMinutesAndExcerpt(source);

  return {
    html,
    headings: collectHeadings(source),
    readingMinutes,
    excerpt: firstParagraph,
  };
}

function collectHeadings(source: string): MarkdownHeading[] {
  const headings: MarkdownHeading[] = [];
  const used = new Map<string, number>();
  const pattern = /^(#{2,6})\s+(.+?)\s*#*\s*$/gm;
  for (const match of source.matchAll(pattern)) {
    const level = match[1].length;
    const text = match[2].replace(/[*_`]/g, "").trim();
    const base = slugify(text) || `section-${headings.length + 1}`;
    const seen = used.get(base) ?? 0;
    used.set(base, seen + 1);
    headings.push({ level, text, id: seen === 0 ? base : `${base}-${seen}` });
  }
  return headings;
}
