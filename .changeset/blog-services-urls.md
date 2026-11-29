---
"@ilovecode33/blog": patch
---

Resolve `/services` links per environment: keep `blog` pointing to `/`, link PR previews to matching
`pr-<N>.*.pages.dev` deployments via hostname or `PUBLIC_PR_NUMBER`, and hide apps that have no
production deployment when running in production.
