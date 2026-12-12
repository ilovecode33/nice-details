---
"@ilovecode33/cat-gallery": patch
"@ilovecode33/ai-rules": patch
---

Run Lighthouse for cat-gallery: the shared lighthouse action now audits the preview deployment
(`/show`) on every affected PR and the production deployment on deploy, with the score summary
posted to the PR preview comment — matching blog, ui-landing, and okr-web. The toolchain rule now
requires Lighthouse coverage for every browser-facing frontend app, enforced by a
`lighthouse-coverage` check in `check:rules`.
