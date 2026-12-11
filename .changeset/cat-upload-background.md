---
"@ilovecode33/cat-gallery": patch
---

Make web-admin uploads return immediately instead of waiting on the whole pipeline per file: picked
files appear instantly as queue placeholders, WebP variants encode in parallel, and the variants
upload first through a new concurrency-limited request pool (decoding stays serialized to bound
memory) so the photo goes live in the gallery as soon as they land. The original file is then
attached in the background via the new `POST /api/admin/photos/:id/original` endpoint (the bulk
`--api` script's single-request flow is unchanged), and the Worker now stores variants in parallel
after validating them all up front.
