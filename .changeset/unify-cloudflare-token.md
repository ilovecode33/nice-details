---
"@ilovecode33/ai-rules": patch
"@ilovecode33/cat-gallery": patch
"@ilovecode33/blog-api": patch
"@ilovecode33/okr-realtime": patch
"@ilovecode33/okr-web": patch
---

Unify Cloudflare deploys on a single API token: the Worker workflows (`deploy-blog-api`,
`deploy-okr-realtime`, `deploy-cat-gallery`) now use the `CLOUDFLARE_API_TOKEN` repository secret
instead of a separate `CLOUDFLARE_WORKERS_API_TOKEN`, matching the Pages workflows. The token
carries the union of scopes (Pages, Workers Scripts, Durable Objects, D1, and R2 edit); the old
secret can be deleted once this lands.
