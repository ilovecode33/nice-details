---
"@ilovecode33/cat-gallery": patch
"@ilovecode33/ai-rules": patch
---

Seed a mock gallery (3 photos) into the cat preview environment before the Lighthouse audit runs, so
preview scores measure the real `/show` rendering path instead of an empty gallery shell (which
inflated Performance to 99). The seed writes the same WebP variant objects and catalog rows the
admin upload path produces (`apps/cat-gallery/scripts/seed-lighthouse-mock.mjs`, idempotent per
preview slug, non-blocking on failure), and the preview comment labels the scores as a mock-gallery
synthetic baseline only when seeding succeeded. The toolchain rule now requires representative
content for preview audits, enforced by a `lighthouse-mock-seed` check in `check:rules`.
