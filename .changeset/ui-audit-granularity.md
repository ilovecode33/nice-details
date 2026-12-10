---
"@ilovecode33/ui": patch
---

Split sheet-internal views out of `PersonalizedAccentSheet` into their own colocated modules
(`WizardStepper`, `PalettePreview`) per the subcomponent rule, tokenize hardcoded sizes in
`Thumbnail`, `Avatar`, `ProgressBar`, and `ActivityIndicator`, and add `prefers-reduced-motion`
guards to `ActivityIndicator`, `FloatingBar`, `ProgressBar`, `Skeleton`, and `ThemeSwitcher`.
