# @ilovecode33/blog-posts

Standalone content and parsing library for the blog articles rendered by `@ilovecode33/blog`.

## What it provides

- `POSTS` — pre-rendered `Post[]` catalog sorted newest-first, generated from the Markdown sources
  in `src/articles/*.md`.
- `findPost(slug)` — looks up a published post by route slug.
- `buildPost`, `createPostCatalog`, `extractPostTitle`, `shortExcerpt`, `findPostIn` — deterministic
  helpers built over `@ilovecode33/md-render` for turning Markdown sources into post records.
- Types (`Post`, `PostEntry`) exported directly from `@ilovecode33/blog-posts`.

## Adding an article

1. Add `<slug>.md` under `src/articles/` starting with a `# Title` heading.
2. Import and register `{ slug, date, markdown }` in `src/posts.ts`.
3. Run `bun run check:md && bunx turbo run typecheck build test --filter=@ilovecode33/blog-posts`.

Markdown sources are bundled to JS modules by `tsdown` during `build`, so consuming apps import
`@ilovecode33/blog-posts` without configuring custom `.md` loader rules.

## Commands

```bash
bunx turbo run typecheck build test --filter=@ilovecode33/blog-posts
bunx turbo run dev --filter=@ilovecode33/blog-posts
```

## Links

- [CHANGELOG.md](CHANGELOG.md)
- [Repository README](../../README.md) and [RELEASING.md](../../RELEASING.md)
- [Library and package rules](../ai-rules/03-architecture/03-library-packages.md) and
  [AI rule index](../ai-rules/README.md)
