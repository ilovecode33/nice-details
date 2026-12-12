# Frontend project conventions

Scope: every frontend app in `apps/*` and every package that renders UI (`packages/ui`,
`packages/ui-core`, `packages/photo-wall`). Framework-neutral packages such as `packages/okr-shared`
keep their own test conventions.

The shared design system in `@ilovecode33/ui` and `@ilovecode33/ui-tokens` is the only owner of
global CSS.

## 1. CSS Modules only

- Every component's styles live in a CSS Module imported by that component:
  `import styles from './Component.module.css'`. Apply classes through the imported map
  (`styles.root`), never through string class names.
- Do not add app-level global stylesheets (`styles.css`, `app.css`, `globals.css`, ...) and do not
  import one from the entry. Wrap the app in `UIFoundation`; it loads the shared
  `@ilovecode33/ui/styles.css` (tokens + base) internally, and component styles travel with the
  component imports. Import `styles.css` explicitly only when using components without
  `UIFoundation`.
- Do not use `:global(...)` for app or component layout. Global selectors are reserved for the
  design system (`packages/ui`, `packages/ui-tokens`).
- Shared UI libraries build in bundleless (transform) mode so component CSS Module imports stay
  attached to the component. Do not reintroduce an aggregate component stylesheet.
- Prefer element selectors scoped under a module class (`.root h1 { ... }`) over global element
  rules.
- A component must not import another component's module or target its hashed class names. Small
  repeated primitives (a field label, input sizing) are duplicated in the owning module rather than
  reaching across ownership.
- Public cross-component hooks, when genuinely needed, use stable `data-*` attributes (for example
  the `data-ui` slots from `@ilovecode33/ui`), not module class names.
- All values come from `@ilovecode33/ui-tokens` custom properties; see
  [`02-mobile-first.md`](../01-design/02-mobile-first.md) and
  [`01-design-principles.md`](../01-design/01-design-principles.md). Phone base first; desktop
  refinements only in `@media (min-width: 768px)`.

## 2. Same-name component, style, test

Each component owns one name and one directory:

```text
Component.tsx
Component.module.css
Component.spec.tsx
```

- **Same base name.** The component, its stylesheet, and its spec use exactly the same name,
  differing only by extension. Do not create `card.styles.css`, `components.css`, `helpers.css`,
  `App.css`, or a spec named after a feature.
- **Colocated.** Keep the trio together: `src/App.*` for the root component and
  `src/components/<Name>.*` for every other component. No global `styles/` or `__tests__/` folders.
- **One component per trio & minimal granularity.** Extract any non-trivial child or distinct card
  into its own trio (`KeyResultRow.tsx`, `KeyResultRow.module.css`, `KeyResultRow.spec.tsx`) instead
  of letting views or forms grow large. Organize non-component modules (`src/storage/`, `src/sync/`,
  `src/i18n/`) into feature folders made of small, single-purpose files rather than one large
  catch-all module. A tiny private render helper may stay in the parent file, but it must use the
  parent's module and be covered by the parent's spec.
- **Every component has a spec.** At minimum it renders, exposes its accessible name/role, and
  covers its main interaction and error path. Tests run with Vitest (`vitest.shared.mts`) and
  Testing Library (`*.spec.tsx`), living next to the component.
- **No orphan files.** Every `*.module.css` and `*.spec.tsx` belongs to a component with the same
  base name. Delete styles and tests when their component is removed.

## 3. Development servers

- Use Bun to start apps from the repository root.
- When an app depends on workspace libraries, include its dependency graph so Turbo builds those
  libraries first and runs their watch tasks alongside the app. For example, start the OKR web app
  with:

  ```sh
  bunx turbo run dev --filter=@ilovecode33/okr-web...
  ```

- Use the same pattern for other apps by replacing the workspace name. Run `bun run dev` only when
  starting every app is intended.

## 4. Theme before the first paint

A dark page must never paint the light base while React mounts. Every app applies the saved theme in
an inline `<head>` script **before any stylesheet renders**, and keeps the browser chrome in sync at
runtime — both from the shared helpers, never a per-app copy:

- Inject `themeBootstrapScript()` from `@ilovecode33/ui/theme` as the first head script
  (`vite.config.ts` `htmlTagsPlugin` with `injectTo: "head-prepend"`). It sets `data-theme`, the
  page background, `theme-color`, and the iOS standalone status-bar style.
- Call `useThemeChrome()` in the app shell so later theme switches repaint the same chrome.
- Set `data-theme` **before** the stylesheet loads; an inline `backgroundColor` alone does not help,
  because the `body` background from the tokens then overrides it with the light palette.

## 5. Links and icons

- **Links use the design-system `Link` component**, never a raw `<a>`: it carries the theme accent
  color from tokens, the standard focus ring, and (with `external`) new-tab semantics,
  `rel="noopener noreferrer"`, a suffix arrow icon, and a screen-reader "(opens in new tab)" suffix.
  Pass a `leadIcon` for a small prefix icon where the destination calls for one. Native anchor
  attributes (`target`, `rel`, `download`, …) pass through. Router links (`react-router-dom` `Link`)
  are for in-app routes and are unaffected. `bun run check:rules` enforces this (`raw-anchor`) in
  every app that depends on `@ilovecode33/ui`.
- **Every web app ships a favicon**: `favicon.svg` + `favicon.ico` in `public/`, linked from
  `index.html` with `rel="icon"`. API-only Workers without an `index.html` are exempt.
  `bun run check:rules` enforces this (`favicon-missing`).
- **Public data dashboards are machine-readable, not SPA-only.** If the page's value is live data
  (status, inventories, PR/CI state), agents must be able to get it without executing JavaScript or
  scraping the rendered DOM: expose a canonical JSON API with an OpenAPI description
  (`/api/openapi.json`), an `llms.txt` discovery index and permissive `robots.txt`, content
  negotiation (`Accept: text/markdown` / `?format=md` on the data route and, where the Worker owns
  the root, on `/` itself), stable ids/enums for every entity (insight `id` codes, group
  `kind`/`permanent` flags), section selection + query filters (`?checks=`, `?pr=`, `?q=`), ETag
  conditional GETs, read-only CORS, and structured JSON error envelopes. Permanent vs ephemeral
  surfaces (production/shared-preview vs per-branch previews) must be explicit in the payload, not
  only implied by a UI tag. See the dev-dashboard implementation (`apps/dev-dashboard/worker/`) for
  the reference shape.

## 6. Checklist

- [ ] No app-level global CSS; the entry imports only the shared design system.
- [ ] The saved theme is applied by `themeBootstrapScript()` before the first paint, and
      `useThemeChrome()` keeps the browser chrome in sync afterwards.
- [ ] Every styled component imports its own `Name.module.css`.
- [ ] `Name.tsx`, `Name.module.css`, and `Name.spec.tsx` share one base name and one directory.
- [ ] No component imports another component's module.
- [ ] No `:global(...)` for app layout.
- [ ] Anchors use the UI `Link` component (no raw `<a>` in UI-based apps).
- [ ] `index.html` links a favicon from `public/`.
- [ ] If the app surfaces live data, it is consumable without JS (JSON API + OpenAPI + `llms.txt` +
      Markdown negotiation + ETag/CORS; see §5).
- [ ] `bunx turbo run typecheck build test` is green.
