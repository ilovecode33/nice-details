# @ilovecode33/blog-posts

## 0.2.1

### Patch Changes

- d54d0af: Add `==text==` and theme-compatible `==text=={color}` highlight rendering to
  `@ilovecode33/md-render`, style highlight marks and update About copy in `@ilovecode33/blog`,
  merge and restructure the Bun/Turborepo/Vite toolchain blog post with sparse highlighted
  takeaways, and test `@ilovecode33/blog-api` routes dynamically against the post catalog.

## 0.2.0

### Minor Changes

- fe97e09: Extract pure Markdown blog articles (`posts/*.md` with YAML frontmatter) into
  `@ilovecode33/blog-posts` and render them inside `@ilovecode33/blog` via `@ilovecode33/md-render`.
