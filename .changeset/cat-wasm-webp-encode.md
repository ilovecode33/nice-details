---
"@ilovecode33/cat-gallery": patch
---

Encode WebP variants with a shipped WASM libwebp codec (`@jsquash/webp`, added for this) running in
a dedicated worker, with main-thread WASM and native-canvas fallbacks. Safari's canvas has no WebP
encoder (it silently falls back to PNG, which the admin page previously rejected), so web uploads
now work in Safari too — including its native HEIC decoding — instead of requiring Chrome/Firefox or
the bulk script. Resizing also switches to stepwise downscale (2400 → 1280 → 640 from the previous
canvas) so the full-resolution bitmap is sampled once instead of three times. Decoding stays native
(hardware-accelerated; HEIC only exists there).
