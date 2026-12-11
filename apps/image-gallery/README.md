# @ilovecode33/image-gallery

TV-style photo wall frontend: a fullscreen display (`/show`) driven by a second control console
(`/control`), both realtime over WebSocket. Built with Vite like the other apps in this monorepo;
the wall itself comes from `@ilovecode33/photo-wall` and the API types from
`@ilovecode33/image-gallery-shared`.

```bash
bunx turbo run dev --filter=@ilovecode33/image-gallery...   # port 3202
```

The dev server proxies `/api` (with WebSocket) and `/uploads` to the Rust backend in
`apps/image-gallery-api` (`API_TARGET`, default `http://localhost:3001`). Each build emits a
`/version.json` manifest that already-open tabs poll, so a new deployment hot-swaps without dropping
the fullscreen display.
