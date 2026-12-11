---
"@ilovecode33/ui": patch
---

Split `PersonalizedAccentSheet` (336 lines) further per the subcomponent rule: the question panel
moved to an internal `AccentQuestionStep` and the generated-palette panel to an internal
`AccentPreviewStep`, each with colocated specs, following the existing
`WizardStepper`/`PalettePreview` pattern. Behaviour unchanged.
