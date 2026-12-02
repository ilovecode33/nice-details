---
"@ilovecode33/ai-rules": patch
"@ilovecode33/editor-core": patch
"@ilovecode33/md-render": patch
"@ilovecode33/photo-wall": patch
"@ilovecode33/ui": patch
"@ilovecode33/ui-core": patch
"@ilovecode33/ui-tokens": patch
"@ilovecode33/blog": patch
"@ilovecode33/ui-landing": patch
---

Split large source modules into minimal single-purpose files organized in feature folders across
shared libraries and frontend apps:

- `@ilovecode33/md-render`, `@ilovecode33/photo-wall`, `@ilovecode33/ui-tokens`,
  `@ilovecode33/ui-core`, `@ilovecode33/editor-core`, and `@ilovecode33/okr-shared/period` now
  organize sub-algorithms and controllers inside focused folders (`src/<feature>/`) with colocated
  unit tests.
- `@ilovecode33/ui` extracts `useScrollLock`, `hooks/sheet/`, `hooks/select/`, `hooks/dock/`,
  `hooks/deform/`, and `hooks/segmentPillDrag/` from interactive components (`Sheet`, `Select`,
  `DockNavigation`, `Segmented`).
- `@ilovecode33/blog` splits `i18n/` and view components (`PostList`, `ArticleView`, `ServicesView`,
  `AboutView`, `SiteNavigation`) into colocated `.tsx`, `.module.css`, and `.spec.tsx` trios.
- `@ilovecode33/ui-landing` organizes translations (`src/i18n/`), live previews (`src/previews/`),
  gallery cards (`src/details/`), photo-wall controls (`src/photoWall/`), reference sections
  (`src/reference/`), hero/routing helpers (`src/landing/`), and reference generation helpers
  (`scripts/reference/`) while documenting the granularity rule in `@ilovecode33/ai-rules`.
