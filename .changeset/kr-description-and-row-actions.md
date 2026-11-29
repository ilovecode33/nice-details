---
"@ilovecode33/okr-shared": minor
"@ilovecode33/okr-web": minor
---

Add an optional `description` to key results, stored with the key result and editable in the
objective editor's expanded panel; the OKR list shows it under the title. The field is additive and
optional, so state stays at version 2 and older records keep reading, merging, and saving without a
migration.

Keep list rows quiet: a key result only shows its Save button once the value differs from the saved
one, and the inline delete action is gone — key results are removed in the objective editor, while
objective deletion keeps its confirmation.

The privacy policy now lists key-result descriptions, so its accepted version is bumped and users
are asked to accept the policy again.
