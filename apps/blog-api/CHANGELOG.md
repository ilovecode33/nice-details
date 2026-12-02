# @ilovecode33/blog-api

## 0.2.0

### Minor Changes

- 9beb358: Decouple blog article content delivery into a dedicated Cloudflare Worker
  (`@ilovecode33/blog-api`) serving `/posts` and `/posts/:slug` from `@ilovecode33/blog-posts`, add
  `summarizeMarkdown` helpers in `@ilovecode33/md-render`, and update `@ilovecode33/blog` to fetch
  and render posts from the API.

### Patch Changes

- Updated dependencies [9beb358]
  - @ilovecode33/md-render@0.2.0
