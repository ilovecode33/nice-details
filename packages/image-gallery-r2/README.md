# @ilovecode33/image-gallery-r2

Read-side strategy plugin for static galleries backed by object storage (Cloudflare R2): it defines
the manifest wire format and a `GallerySource` implementation that serves the whole gallery from one
JSON manifest — no API server, no realtime channel, no write path.

```ts
import { createR2ManifestSource } from "@ilovecode33/image-gallery-r2";

const source = createR2ManifestSource("https://cdn.example.com/manifest.json");
const config = await source.fetchConfig(); // { title, subtitle, images }
const batch = await source.fetchPlaylist(12); // random batch, like the API
```

Identity is two-level content addressing. Each manifest entry stores the full SHA-256 of the
original photo (`sourceHash`, the same definition the Rust backend uses for dedupe) plus, per
variant, the SHA-256 of the encoded bytes (`hash`) from which the object key derives — so immutable
URLs are always a function of the exact bytes served. Variant keys resolve against the manifest's
`baseUrl`, keeping the images domain movable.

The writer side (local compression, EXIF stripping, R2 upload) lives in the deploying app — see
`apps/image-gallery/scripts/upload-to-r2.mjs` — because it needs native tooling (`sharp`) that a
shared library should not drag in. This package is the reader: types, URL resolution, and the
`GallerySource` strategy an app plugs in by configuration.
