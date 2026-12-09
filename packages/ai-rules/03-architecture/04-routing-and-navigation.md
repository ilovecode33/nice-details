# Routing and Back Navigation

Scope: Every frontend app in `apps/*`.

Users should always know where they are, where Back will take them, and how to jump to any ancestor
route without getting trapped in loops or losing context.

## 1. Single route model

- Model the active view as a single discriminated union (e.g., `gallery | roadmap | reference`) or a
  declarative route table — never scattered booleans that can represent two views at once.
- Give every top-level view and detail page a canonical path (or explicit route state) so reloads,
  deep links, and browser Back/Forward (`popstate`) stay consistent.

## 2. Back button contract (contextual return + canonical fallback)

- **Contextual return**: When navigating forward into a subpage (`pushState` or in-app stack push),
  record the immediate origin (`from`) in `history.state` (or the app navigation controller).
- **Preserve origin on in-place replacements**: Switching sibling items inside the same detail view
  (for example, picking another component in the reference sidebar via `replaceState`) keeps the
  existing `from` origin so Back exits the section in one click instead of stepping through every
  browsed item.
- **Browser history parity**: When an in-app `from` origin exists in `history.state`, invoke
  `window.history.back()` instead of pushing a duplicate return entry. When the page was opened
  directly (bookmark, refresh, or external link with no in-app origin), fall back deterministically
  to the route's **canonical parent** (for example, `/` for `/reference/:name` or `/roadmap`).
- **Accurate label**: Label the Back button after its actual destination (`Back to roadmap` when
  returning to Roadmap, `Back to gallery` when returning to Gallery) — never a hardcoded label that
  contradicts where the button navigates.

## 3. Breadcrumb contract (hierarchical trail)

- Pair detail and nested subpage headers with `<Breadcrumb>` from `@ilovecode33/ui`.
- **Distinct from Back**:
  - Back performs a single contextual step to the previous view.
  - Breadcrumb displays the full location trail (`Root › Section › Current page`), letting users
    jump straight to either the root or an intermediate ancestor in one tap.
- Mark the final item with `aria-current="page"` (handled by `<Breadcrumb>`). Ancestor items with
  URLs render native `<a href="...">` links alongside SPA click handlers so middle-click and open in
  new tab continue to work.
- Do not render `<Breadcrumb>` on top-level root screens where the trail would only have one item.

## 4. Scroll behavior

- Reset scroll position to the top on forward navigation into a new page or subpage.
- Restore saved scroll positions only when returning to the primary scroll surface or via browser
  history restoration.
