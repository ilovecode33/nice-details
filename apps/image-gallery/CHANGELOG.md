# @ilovecode33/image-gallery

## 0.1.3

### Patch Changes

- aef6e1b: Add the design-system `Link` component: theme-accent styling from tokens, 2px accent
  focus ring, optional leading icon, and `external` mode (new tab + `rel="noopener noreferrer"` +
  suffix arrow icon + screen-reader suffix). Wired into the landing component gallery (Navigation
  group, live example) and migrated every raw `<a>` in UI-based apps to it (auth-gatekeeper,
  cat-gallery, dev-dashboard, image-gallery). Every web app that lacked one now ships
  `favicon.svg` + `favicon.ico` in `public/`, linked from `index.html` (blog, cat-gallery,
  dev-dashboard, editor, image-gallery, ui-landing). The frontend conventions now require both,
  enforced by `check:rules` (`raw-anchor`, `favicon-missing` in the workspace-conventions
  checkpoint).
- Updated dependencies [aef6e1b]
  - @ilovecode33/ui@0.17.0
  - @ilovecode33/ui-types@0.17.0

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
