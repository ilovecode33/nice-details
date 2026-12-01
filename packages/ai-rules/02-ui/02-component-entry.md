# Component entry criteria

Scope: Project-wide: every PR adding or modifying a UI component in any app or UI package.

Every PR adding a component must satisfy all of the following:

- [ ] **Single responsibility** — its purpose is one sentence; no overlap with existing components.
- [ ] **Minimal API** — props extend native HTML attributes where possible; no boolean-flag
      explosion.
- [ ] **Complete types** — props and contracts are fully typed and pass `tsc --noEmit`. For
      `@ilovecode33/ui` and `@ilovecode33/ui-core`, shared types live in `@ilovecode33/ui-types`,
      grouped by domain (`semantics`, `deform`, `toggle`, `selection`, `disclosure`, `list`,
      `sheet`, `field`, `feedback`, `media`, `navigation`, `floating`, `appearance`, `foundation`,
      `primitives`), and consumers import them directly without re-export.
- [ ] **Real usage showcase** — non-trivial components appear in a real usage scenario in the host
      app (and in `apps/ui-landing` under **Component details** when added to `@ilovecode33/ui`),
      not an isolated widget array.
- [ ] **Accessible** — correct role, aria-label, focus ring, 44pt touch target.
- [ ] **Design tokens only** — every custom property, including derived recipes (`--icon-*`,
      `--glow-*`, `--seg-thumb-*`, `--btn-glow*`, `--bg-gradient`), comes from
      `@ilovecode33/ui-tokens` (`generated/styles.css`), with no hardcoded token values in apps or
      components.
- [ ] **Colocation & coverage** — every component lives next to its `<Component>.module.css` and
      `<Component>.spec.tsx`, all named after the component. Shared hooks live in `src/hooks/` with
      their own specs; state/logic contracts are covered by unit tests. Component structural
      snapshots live at `src/components/__snapshots__/<Component>.spec.tsx.snap`, normalize
      generated IDs and reset persisted globals, and are regenerated deliberately with
      `bun test --preload ../../scripts/bun-test-preload.ts -u` — never hand-edited.
- [ ] **Stylesheet ownership** — class names are read directly from the imported CSS Module
      (`styles.root`); no class-name mapper is used. A rule must not target a class defined in
      another module — import that module's own class map instead. Cross-component hooks use stable
      `data-*` / `data-ui` slots rather than hashed CSS Module class names.
- [ ] **Mobile-first CSS** — phone base rules; no horizontal scrolling at 375px.
- [ ] **Reduced motion** — animation is disabled when `prefers-reduced-motion: reduce` is set.
- [ ] **No unexplained runtime dependencies** — avoid adding runtime dependencies without explaining
      why first. Reusable UI packages reuse `lucide-react` icons sized via `--icon-sm/md/lg` tokens
      and `svg:global(.lucide)` instead of inconsistent Unicode glyphs.
- [ ] **i18n boundary** — reusable UI packages pass all user-facing text via props with English
      defaults and never depend on an i18n package; apps localize through their own app-level i18n
      module.
