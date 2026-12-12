---
"@ilovecode33/cat-gallery": patch
---

Add a non-fullscreen browse view at `/browse` for watching on phones and desktop browsers: a
responsive thumbnail grid (2 columns on phones, auto-fill wider columns from 768px, thumb variants
with lazy loading and aspect-ratio boxes to avoid layout shift) and a large-photo lightbox with
touch swipe, keyboard arrows/Esc, prev/next buttons (44px touch targets), and safe-area padding. The
`/show` fullscreen prompt now links here as the non-fullscreen alternative; the wall itself is
unchanged. Localized in en/zh-TW/de.
