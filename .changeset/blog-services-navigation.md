---
"@ilovecode33/blog": minor
---

Add `/services` navigation page to Blog app

- New `/services` route that lists monorepo services with environment-aware URLs (localhost dev URLs
  locally, matching `pr-<N>.*.pages.dev` URLs in PR previews via hostname or `PUBLIC_PR_NUMBER`, and
  live production hosts in production)
- Blog now wraps in `UIFoundation` with full i18n (en, zh-TW, de) for all user-facing text
- Added language, theme and accent pickers on the About page for live customization
- Updated DockNavigation to include Services link
- Blog becomes the monorepo entry point
