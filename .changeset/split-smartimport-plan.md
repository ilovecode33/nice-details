---
"@ilovecode33/okr-shared": patch
---

Split the 695-line `smartImport/plan.ts` into single-concern modules under `smartImport/plan/`
(`records`, `normalize`, `dates`, `keyResult`, `create`, `update`, `summary`, and an `index` entry)
per the minimum-granularity rule. Behaviour is unchanged; `planSmartImport` is still exported from
the package entry.
