---
"@ilovecode33/ui": minor
"@ilovecode33/cat-gallery": patch
"@ilovecode33/auth-gatekeeper": patch
"@ilovecode33/dev-dashboard": patch
"@ilovecode33/image-gallery": patch
"@ilovecode33/blog": patch
"@ilovecode33/editor-app": patch
"@ilovecode33/ui-landing": patch
"@ilovecode33/repo-rules": patch
---

Add the design-system `Link` component: theme-accent styling from tokens, 2px accent focus ring,
optional leading icon, and `external` mode (new tab + `rel="noopener noreferrer"` + suffix arrow
icon + screen-reader suffix). Wired into the landing component gallery (Navigation group, live
example) and migrated every raw `<a>` in UI-based apps to it (auth-gatekeeper, cat-gallery,
dev-dashboard, image-gallery). Every web app that lacked one now ships `favicon.svg` + `favicon.ico`
in `public/`, linked from `index.html` (blog, cat-gallery, dev-dashboard, editor, image-gallery,
ui-landing). The frontend conventions now require both, enforced by `check:rules` (`raw-anchor`,
`favicon-missing` in the workspace-conventions checkpoint).
