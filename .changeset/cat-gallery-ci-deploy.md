---
"@ilovecode33/cat-gallery": patch
---

Split cat-gallery deployment into CI test and production: CI gains a dedicated `cat-gallery-worker`
job (typecheck/build/test, `wrangler deploy --dry-run`, and a local closed-loop smoke test via
`scripts/smoke-test.sh`), and a new `deploy-cat-gallery.yml` production workflow ships `main` only —
building with `VITE_GALLERY_MANIFEST_URL=/api/gallery.json`, ensuring the R2 buckets, deploying the
Worker, applying D1 migrations remotely, and optionally syncing `ADMIN_TOKEN` from the
`CAT_GALLERY_ADMIN_TOKEN` repository secret.
