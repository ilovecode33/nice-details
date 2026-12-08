import { Marked, type Tokens } from "marked";
import { highlightExtension } from "./highlight";
import { renderMermaidFlowchart } from "./mermaid";
import { collectHeadings, deriveReadingMinutesAndExcerpt } from "./metadata";
import { escapeHtml, safeUrl, slugify } from "./sanitize";
import type { MarkdownDocument, MarkdownHeading, MarkdownOptions } from "./types";

/** Plain text of an inline token list, used for headings. */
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

  marked.use(highlightExtension, {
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
      code({ text, lang }: Tokens.Code) {
        const language = (lang ?? "").trim().split(/\s+/)[0]?.toLowerCase() ?? "";
        if (language === "mermaid") {
          const rendered = renderMermaidFlowchart(text);
          if (rendered) return `${rendered}\n`;
        }
        const classAttr = language ? ` class="language-${escapeHtml(language)}"` : "";
        return `<pre><code${classAttr}>${escapeHtml(text)}</code></pre>\n`;
      },
    },
  });

  return String(marked.parse(source)).trim();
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
