# @ilovecode33/md-render

Markdown to HTML for article content, built on [`marked`](https://marked.js.org). It renders trusted
in-repo Markdown, escapes raw HTML, drops unsafe link and image schemes, and derives the metadata a
blog page needs: heading outline, reading time, and an excerpt.

## Usage

```ts
import { renderMarkdown, renderMarkdownDocument } from "@ilovecode33/md-render";

const html = renderMarkdown("## Hello\n\nText with **emphasis**.");

const document = renderMarkdownDocument(articleSource);
document.html; // "<h2 id=\"hello\">Hello</h2>…"
document.headings; // [{ level: 2, text: 'Hello', id: 'hello' }]
document.readingMinutes; // 1..N (200 words per minute)
document.excerpt; // first paragraph as plain text
```

Render the HTML with a readonly editor (as the blog does) or insert it into an article container.

## API

| Export                                     | Description                                                                                                                                                                                                                             |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `renderMarkdown(source, options?)`         | HTML for the source. GFM is on, `==text==` / `==text=={color}` highlights render to `<mark>`, raw HTML is escaped, and `javascript:`/`data:` links fall back to `#` unless `escapeHtml: false`. Headings get stable, de-duplicated ids. |
| `renderMarkdownDocument(source, options?)` | Everything above plus `headings` (levels 2–6, for a table of contents), `readingMinutes`, and `excerpt`.                                                                                                                                |
| `resolveHighlightColor(rawColor)`          | Validates and resolves a highlight color specifier (`accent`, `success`, `danger`, `--token`, `var(--token)`, hex, named color, or CSS color function) while dropping unsafe values.                                                    |
| `renderMermaidFlowchart(source)`           | Renders a Mermaid `flowchart` / `graph` definition directly to a theme-tokenized inline SVG `<figure class="md-mermaid">` (automatically invoked for ` ```mermaid ` fences inside `renderMarkdown`).                                    |
| `parseMermaidFlowchart(source)`            | Parses Mermaid flowchart syntax (directions, shapes, edge labels, subgraphs, `:::primary`/`:::accent`/`:::muted` tones) into a structured `FlowGraph`.                                                                                  |
| `layoutMermaidFlowchart(graph)`            | Computes a deterministic layered layout for a `FlowGraph`.                                                                                                                                                                              |
| `slugify(text)`                            | Anchor slug used for heading ids.                                                                                                                                                                                                       |
| `countWords(markdown)`                     | Word count after stripping Markdown syntax.                                                                                                                                                                                             |

## Notes

- Markdown sources are trusted repository content; the renderer still sanitises URLs and HTML so an
  unexpected source cannot inject script tags.
- The renderer is runtime-agnostic (no DOM, no Bun-only APIs) so it also works in tests and on the
  server. Bun ships a `Bun.markdown` helper, but it is tied to the Bun runtime; this package keeps
  the blog portable.
- Images and links keep their text; unsupported schemes fall back to `#` instead of throwing.

## Development

```sh
bunx turbo run typecheck build test --filter=@ilovecode33/md-render
```
