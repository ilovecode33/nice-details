---
"@ilovecode33/okr-realtime": patch
---

Fix the OKR realtime production deploy, which has been failing since before the Cloudflare-token
unification: `deploy-okr-realtime.yml` never built the worker's workspace dependencies, so wrangler
bundling could not resolve `@ilovecode33/okr-shared/protocol` (its export points at the tsdown-built
`dist/`). The workflow now runs `turbo run build --filter=@ilovecode33/okr-realtime...` before
deploying, mirroring `deploy-blog-api`.
