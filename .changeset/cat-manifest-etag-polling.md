---
"@ilovecode33/cat-gallery": patch
"@ilovecode33/image-gallery-r2": patch
---

Stop strongly caching the gallery manifest and revalidate it live instead. The manifest endpoint now
serves `Cache-Control: public, max-age=0, must-revalidate` with a content-hash ETag (excluding
`generatedAt`), answering conditional requests with a bodyless 304 — the previous
`max-age=60, stale-while-revalidate=86400` let browsers serve a stale disk-cached manifest. The
`/show` gallery context now revalidates every 15s via a new `forceRefresh` option on the r2 source's
`fetchConfig`/`fetchPlaylist`, applying uploads, purges, and settings changes without a manual
reload and skipping state updates when nothing changed.
