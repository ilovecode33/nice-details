# @ilovecode33/blog-api

## 0.2.5

### Patch Changes

- Updated dependencies [4246e0d]
- Updated dependencies [1935b43]
  - @ilovecode33/blog-posts@0.2.2
  - @ilovecode33/md-render@0.4.1

## 0.2.4

### Patch Changes

- cc66ed5: Unify Cloudflare deploys on a single API token: the Worker workflows (`deploy-blog-api`,
  `deploy-okr-realtime`, `deploy-cat-gallery`) now use the `CLOUDFLARE_API_TOKEN` repository secret
  instead of a separate `CLOUDFLARE_WORKERS_API_TOKEN`, matching the Pages workflows. The token
  carries the union of scopes (Pages, Workers Scripts, Durable Objects, D1, and R2 edit); the old
  secret can be deleted once this lands.

## 0.2.3

### Patch Changes

- Updated dependencies [49009eb]
  - @ilovecode33/md-render@0.4.0

## 0.2.2

### Patch Changes

- Updated dependencies [ec96f65]
  - @ilovecode33/md-render@0.3.1

## 0.2.1

### Patch Changes

- d54d0af: Add `==text==` and theme-compatible `==text=={color}` highlight rendering to
  `@ilovecode33/md-render`, style highlight marks and update About copy in `@ilovecode33/blog`,
  merge and restructure the Bun/Turborepo/Vite toolchain blog post with sparse highlighted
  takeaways, and test `@ilovecode33/blog-api` routes dynamically against the post catalog.
- Updated dependencies [d54d0af]
  - @ilovecode33/md-render@0.3.0
  - @ilovecode33/blog-posts@0.2.1

## 0.2.0

### Minor Changes

- 9beb358: Decouple blog article content delivery into a dedicated Cloudflare Worker
  (`@ilovecode33/blog-api`) serving `/posts` and `/posts/:slug` from `@ilovecode33/blog-posts`, add
  `summarizeMarkdown` helpers in `@ilovecode33/md-render`, and update `@ilovecode33/blog` to fetch
  and render posts from the API.

### Patch Changes

- Updated dependencies [9beb358]
  - @ilovecode33/md-render@0.2.0
