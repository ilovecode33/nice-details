import { Marked, type Token, type Tokens } from "marked";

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

const HIGHLIGHT_THEME_TOKENS: Record<string, string> = {
  accent: "var(--accent)",
  "accent-soft": "var(--accent-soft)",
  "accent-tint": "var(--accent-tint)",
  "accent-glow": "var(--accent-glow)",
  success: "var(--success)",
  "success-soft": "var(--success-soft)",
  danger: "var(--danger)",
  "danger-soft": "var(--danger-soft)",
  primary: "var(--accent)",
};

function hasBalancedParens(value: string): boolean {
  let depth = 0;
  for (const ch of value) {
    if (ch === "(") depth += 1;
    else if (ch === ")") {
      depth -= 1;
      if (depth < 0) return false;
    }
  }
  return depth === 0;
}

/**
 * Resolves a Markdown highlight color specifier to a safe CSS color or theme
 * token (`accent`, `success`, `danger`, `--token`, `var(--token)`, hex, named
 * color, or CSS color function). Unsafe values are dropped.
 */
export function resolveHighlightColor(rawColor: string | undefined): string | undefined {
  const value = (rawColor ?? "").trim();
  if (!value) return undefined;

  const themed = HIGHLIGHT_THEME_TOKENS[value.toLowerCase()];
  if (themed) return themed;

  if (/^--[a-zA-Z0-9_-]+$/.test(value)) return `var(${value})`;

  const cssVarMatch = /^var\(\s*(--[a-zA-Z0-9_-]+)\s*\)$/.exec(value);
  if (cssVarMatch) return `var(${cssVarMatch[1]})`;

  if (/^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value)) return value;
  if (/^[a-zA-Z]{3,32}$/.test(value)) return value;

  if (
    /^(?:rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch|color-mix)\([^;{}<>'"\\]+\)$/i.test(value) &&
    !/(?:url|expression)\s*\(/i.test(value) &&
    hasBalancedParens(value)
  ) {
    return value;
  }

  return undefined;
}

function isTranslucentHighlight(color: string): boolean {
  const lower = color.toLowerCase();
  if (/^(?:rgba|hsla|color-mix)\(/.test(lower)) return true;
  if (/^var\(--[a-zA-Z0-9_-]+-(?:soft|tint)\)$/.test(color)) return true;
  if (/^#[0-9a-f]{4}$/.test(lower) && !lower.endsWith("f")) return true;
  if (/^#[0-9a-f]{8}$/.test(lower) && !lower.endsWith("ff")) return true;
  return /\//.test(color);
}

function hasBalancedBackticks(value: string): boolean {
  const ticks = value.match(/`+/g);
  if (!ticks) return true;
  let open: string | null = null;
  for (const run of ticks) {
    if (open === null) open = run;
    else if (open === run) open = null;
  }
  return open === null;
}

function isValidHighlightBody(content: string): boolean {
  return (
    !/^\s|\s$/.test(content) &&
    !/^[.,;:!?)\]}]/.test(content) &&
    !content.endsWith("\\") &&
    hasBalancedBackticks(content)
  );
}

function stripHighlightSyntax(source: string): string {
  return source.replace(
    /(^|[^\\=])==((?:[^=\n]|=(?!=)|\n(?![ \t]*\n))+?)==(?:\{[^}\n]+\})?(?!=)/g,
    (full, prefix: string, content: string) =>
      isValidHighlightBody(content) ? `${prefix}${content}` : full,
  );
}

interface HighlightToken extends Tokens.Generic {
  type: "highlight";
  raw: string;
  text: string;
  color?: string;
  tokens: Token[];
}

const HIGHLIGHT_START = /(?:^|[^\\=])==(?![\s=.,;:!?)\]}])/;
const HIGHLIGHT_RULE = /^==((?:[^=\n]|=(?!=)|\n(?![ \t]*\n))+?)==(?:\{([^}\n]+)\})?(?!=)/;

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
  return stripHighlightSyntax(markdown)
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
    extensions: [
      {
        name: "highlight",
        level: "inline",
        start(src: string) {
          const match = HIGHLIGHT_START.exec(src);
          if (!match) return undefined;
          return match[0].startsWith("==") ? match.index : match.index + 1;
        },
        tokenizer(src: string) {
          const match = HIGHLIGHT_RULE.exec(src);
          if (!match) return undefined;
          const content = match[1];
          if (!isValidHighlightBody(content)) return undefined;
          const color = resolveHighlightColor(match[2]);
          const token: HighlightToken = {
            type: "highlight",
            raw: match[0],
            text: content,
            color,
            tokens: this.lexer.inlineTokens(content),
          };
          return token;
        },
        renderer(token) {
          const highlightToken = token as HighlightToken;
          const body = this.parser.parseInline(highlightToken.tokens);
          if (!highlightToken.color) {
            return `<mark>${body}</mark>`;
          }
          const safeColor = escapeHtml(highlightToken.color);
          const background = isTranslucentHighlight(highlightToken.color)
            ? "var(--md-highlight)"
            : "color-mix(in srgb, var(--md-highlight) 22%, transparent)";
          return `<mark data-highlight-color="${safeColor}" style="--md-highlight:${safeColor};background-color:${background}">${body}</mark>`;
        },
      },
    ],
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
    const text = stripHighlightSyntax(match[2]).replace(/[*_`]/g, "").trim();
    const base = slugify(text) || `section-${headings.length + 1}`;
    const seen = used.get(base) ?? 0;
    used.set(base, seen + 1);
    headings.push({ level, text, id: seen === 0 ? base : `${base}-${seen}` });
  }
  return headings;
}
