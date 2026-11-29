---
"@ilovecode33/okr-shared": major
"@ilovecode33/okr-web": patch
---

Replace the percent/number/currency unit modes with plain numeric key results. Write a unit such as
`%` or `$` in the title when needed, and use a target of 100 for percentages. The stored document
moves to version 2: reading a version 1 record drops the old `unit` field and the app writes the
migrated copy back once. `formatValue` now takes `(value, locale?)` and the `KRUnit`/`KRUnitSchema`
exports are removed.
