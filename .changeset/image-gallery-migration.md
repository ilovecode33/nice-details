---
"@ilovecode33/image-gallery": patch
"@ilovecode33/image-gallery-shared": patch
"@ilovecode33/photo-wall": patch
---

Migrate the standalone image-gallery project into this monorepo: the frontend becomes
`apps/image-gallery` (Vite, port 3202) and the Rust backend moves to `apps/image-gallery-api` (Cargo
workspace, port 3001), sharing `packages/image-gallery-shared` (protobuf schema, generated types,
frontend contracts) so the proto stays the single source of truth. Fullscreen helpers move into
`@ilovecode33/photo-wall` (`enterFullscreen` / `exitFullscreen` / `isFullscreen`), and the
frontend's styles are converted to colocated CSS Modules.
