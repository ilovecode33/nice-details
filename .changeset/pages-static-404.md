---
"@ilovecode33/blog": patch
"@ilovecode33/ui-landing": patch
"@ilovecode33/okr-web": patch
---

Add `public/static/404.html` (with `Cache-Control: no-store`) and remove `/* /index.html 200`
`_redirects` on Cloudflare Pages apps so missing `/static/*` chunks return `404` instead of
poisoning `immutable` edge and browser caches with `200 text/html` SPA fallbacks.
