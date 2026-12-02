# @ilovecode33/blog-posts

Pure Markdown content package for the blog. Article sources live in `posts/*.md` as plain Markdown
files with YAML frontmatter; rendering is handled downstream by `@ilovecode33/blog` via
`@ilovecode33/md-render`.

## What it provides

- `RAW_POSTS` — array of `{ slug, date, markdown }` automatically discovered from `posts/*.md`,
  ordered newest-first (frontmatter stripped cleanly from `markdown`).
- `findRawPost(slug)` — looks up a raw post entry by its route slug.
- `extractFrontmatter`, `parseRawPost`, `sortRawPosts`, `findRawPostIn`, and `RawPost` type.
- `./posts/<slug>.md` subpath exports for direct raw file access.

This package intentionally has **zero runtime dependencies**: it stores and exposes only raw
Markdown + metadata, never HTML.

## Adding an article

Drop a single `<slug>.md` file into `posts/` starting with YAML frontmatter and a `# Title` heading:

```markdown
---
date: 2026-12-03
---

# My New Post
```

No TypeScript or registry file needs to be edited — `tsdown` and `vitest` discover every
`posts/*.md` file automatically. Run
`bun run check:md && bunx turbo run typecheck build test --filter=@ilovecode33/blog-posts`.

## Links

- [CHANGELOG.md](CHANGELOG.md)
- [Repository README](../../README.md) and [RELEASING.md](../../RELEASING.md)
- [Library and package rules](../ai-rules/03-architecture/03-library-packages.md)
