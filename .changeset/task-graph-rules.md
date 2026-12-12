---
"@ilovecode33/ai-rules": patch
---

Add task-graph scheduling rules: classify every serial edge (data, control, shared-state,
fail-fast), run read-only verification as parallel waves, and enforce the machine-checkable graph
invariants (Turbo `^build` edges, justified root script chains, independent CI jobs, rule index
completeness) in `check:rules`. Also records the self-driving measurement rule (decidable questions
are measured with `gh`/`cf`, not deferred), documents the local `gh` and `cf` CLIs in the toolchain
rule, and lands the measured CI verdict: `verify` job steps are not split into parallel jobs because
per-job setup (~10s median) dwarfs the movable steps (~1s median) and `verify` is off the CI
critical path.
