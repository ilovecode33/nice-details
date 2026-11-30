---
"@ilovecode33/ui": minor
"@ilovecode33/blog": patch
"@ilovecode33/ui-landing": patch
"@ilovecode33/okr-web": patch
---

Share the pre-paint theme bootstrap so a dark page never flashes the light base. `@ilovecode33/ui`
gains a React-free `./theme` subpath with `themeBootstrapScript()` — an inline head script that sets
`data-theme`, the page background, `theme-color`, and the iOS standalone status-bar style before the
first stylesheet renders — plus `applyThemeChrome()` and `useThemeChrome()` for later switches, and
`THEME_STORAGE_KEY` as the single storage key.

okr-web previously only set an inline background and never `data-theme`, so the token palette stayed
light until React mounted (the white flash); blog and ui-landing each carried their own copy of the
theme script. All three apps now inject the shared script from their Rsbuild config, and the per-app
copies are gone.
