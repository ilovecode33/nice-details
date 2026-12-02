---
"@ilovecode33/md-render": minor
"@ilovecode33/blog-api": minor
"@ilovecode33/blog": minor
---

Decouple blog article content delivery into a dedicated Cloudflare Worker (`@ilovecode33/blog-api`)
serving `/posts` and `/posts/:slug` from `@ilovecode33/blog-posts`, add `summarizeMarkdown` helpers
in `@ilovecode33/md-render`, and update `@ilovecode33/blog` to fetch and render posts from the API.
