# @ilovecode33/md-render

## 0.3.0

### Minor Changes

- d54d0af: Add `==text==` and theme-compatible `==text=={color}` highlight rendering to
  `@ilovecode33/md-render`, style highlight marks and update About copy in `@ilovecode33/blog`,
  merge and restructure the Bun/Turborepo/Vite toolchain blog post with sparse highlighted
  takeaways, and test `@ilovecode33/blog-api` routes dynamically against the post catalog.

## 0.2.0

### Minor Changes

- 9beb358: Decouple blog article content delivery into a dedicated Cloudflare Worker
  (`@ilovecode33/blog-api`) serving `/posts` and `/posts/:slug` from `@ilovecode33/blog-posts`, add
  `summarizeMarkdown` helpers in `@ilovecode33/md-render`, and update `@ilovecode33/blog` to fetch
  and render posts from the API.

## 0.1.2

### Patch Changes

- 415a58c: Migrate workspace tooling to Vite 8, tsdown, Vitest, Oxlint, and Oxfmt, scope Turborepo
  cache env/inputs per app, and document infrastructure and caching standards in
  `packages/ai-rules`.

## 0.1.1

### Patch Changes

- 7552da2: Replace Rslib and Rsbuild with Bun (`scripts/bun-build-lib.ts` and
  `scripts/bun-build-app.ts`) across every library and frontend app, consolidate CI workflows
  (`verify` + `e2e` in `ci.yml`), add an external dependency update rule in `packages/ai-rules`, and
  update open-source notices and repository docs accordingly.

## 0.1.0

### Minor Changes

- 6725deb: Add `@ilovecode33/md-render`, a `marked`-based Markdown to HTML renderer for article
  content: GFM (tables, task lists), escaped raw HTML, unsafe link/image schemes replaced with `#`,
  stable de-duplicated heading ids, and a `renderMarkdownDocument` helper that also returns the
  heading outline, reading time, and an excerpt.

  The blog now publishes a Markdown article — "What Bun can do today", about the Bun 1.4 runtime,
  toolchain, and which of its features this repository does not use yet — imported as a raw string
  and rendered with the new library. The article page shows the computed reading time and a Markdown
  badge, Article typography covers code, quotes, lists, and a phone-scrollable comparison table, and
  the blog no longer loads `@ilovecode33/editor-core` for articles.
