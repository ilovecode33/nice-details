# PR checklist

Scope: Project-wide: use for every PR that adds or changes UI components or interactive behavior.

```md
### Entry checks

- [ ] Single responsibility
- [ ] Minimal API / complete types
- [ ] Real usage scenario (and landing page showcase for shared UI)
- [ ] a11y (role / aria / focus / 44pt)
- [ ] Design tokens only
- [ ] Floating menus/overlays portal to `document.body` at `--z-portal` (no parent `z-index` hacks)
- [ ] 375px mobile-first / no horizontal scroll
- [ ] Reduced motion
- [ ] No unexplained runtime dependency
- [ ] Props/English defaults in libraries; localized copy in apps
```
