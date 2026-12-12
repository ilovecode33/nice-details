---
"@ilovecode33/cat-gallery": patch
---

Move the /show fullscreen prompt from a centered full-screen scrim (which dimmed and blurred the
photo wall behind it) to a small bottom-right pill above the version badge, with no backdrop blur —
the wall stays sharp and unobscured from first paint, giving a fuller fullscreen viewing experience.
Clicks pass through the pill to the page-level fullscreen handler; only the browse link captures
them.
