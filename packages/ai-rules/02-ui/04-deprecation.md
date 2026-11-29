# Deprecation and removal

Scope: Project-wide: every shared package, component, and public API.

- Unused by any app for six months (and absent from any public showcase) → mark `@deprecated`,
  remove in the next version.
- Cannot satisfy the HIG / touch / safety rules without breaking the existing API → remove or
  replace it cleanly rather than keeping a compromise version.
- When removing or replacing an API, document the migration path in the changeset / changelog.

---
