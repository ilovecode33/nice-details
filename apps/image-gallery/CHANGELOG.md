# @ilovecode33/image-gallery

## 0.1.2

### Patch Changes

- Updated dependencies [ed43455]
  - @ilovecode33/photo-wall@0.3.7
  - @ilovecode33/image-gallery-shared@0.1.2

## 0.1.1

### Patch Changes

- c2ee9eb: Migrate the standalone image-gallery project into this monorepo: the frontend becomes
  `apps/image-gallery` (Vite, port 3202) and the Rust backend moves to `apps/image-gallery-api`
  (Cargo workspace, port 3001), sharing `packages/image-gallery-shared` (protobuf schema, generated
  types, frontend contracts) so the proto stays the single source of truth. Fullscreen helpers move
  into `@ilovecode33/photo-wall` (`enterFullscreen` / `exitFullscreen` / `isFullscreen`), and the
  frontend's styles are converted to colocated CSS Modules.
- Updated dependencies [c2ee9eb]
  - @ilovecode33/image-gallery-shared@0.1.1
  - @ilovecode33/photo-wall@0.3.6
