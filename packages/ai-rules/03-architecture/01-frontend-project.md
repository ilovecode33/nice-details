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
- **One component per trio.** Extract a non-trivial child into its own trio (`KeyResultRow.tsx`,
  `KeyResultRow.module.css`, `KeyResultRow.spec.tsx`) instead of hiding it in the parent. A tiny
  private render helper may stay in the parent file, but it must use the parent's module and be
  covered by the parent's spec.
- **Every component has a spec.** At minimum it renders, exposes its accessible name/role, and
  covers its main interaction and error path. Tests use Rstest with Testing Library (`*.spec.tsx`)
  and live next to the component.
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
  (`html.tags: [{ tag: 'script', children: themeBootstrapScript(), head: true }]`). It sets
  `data-theme`, the page background, `theme-color`, and the iOS standalone status-bar style.
- Call `useThemeChrome()` in the app shell so later theme switches repaint the same chrome.
- Set `data-theme` **before** the stylesheet loads; an inline `backgroundColor` alone does not help,
  because the `body` background from the tokens then overrides it with the light palette.
- A cold load (no service worker yet, bundles still downloading) must show the shared boot loader
  instead of an empty page: inject `createBootLoader()`'s `style`/`attrs`/`children` through
  `html.tags`; it hides itself via `#root:not(:empty) ~ #boot-loader` and respects reduced motion.

## 5. Checklist

- [ ] No app-level global CSS; the entry imports only the shared design system.
- [ ] The saved theme is applied by `themeBootstrapScript()` before the first paint, and
      `useThemeChrome()` keeps the browser chrome in sync afterwards.
- [ ] The cold load shows `createBootLoader()`'s dots until `#root` is filled.
- [ ] Every styled component imports its own `Name.module.css`.
- [ ] `Name.tsx`, `Name.module.css`, and `Name.spec.tsx` share one base name and one directory.
- [ ] No component imports another component's module.
- [ ] No `:global(...)` for app layout.
- [ ] `bunx turbo run typecheck build test` is green.
