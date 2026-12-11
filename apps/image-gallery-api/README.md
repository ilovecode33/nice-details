# @ilovecode33/image-gallery-api

Rust backend for the image gallery: an HTTP/WebSocket API (`gallery-api`) and a transcoding worker
(`gallery-worker`), sharing types from the `gallery-shared` crate. The protobuf schema lives in
`packages/image-gallery-shared/proto/gallery.proto` (single source of truth for Rust and TypeScript)
and is compiled at build time via the vendored protoc in `crates/shared/build.rs`.

This is a Cargo workspace, not a Turbo package (same precedent as `packages/ui-swift`), so it builds
outside the JS pipeline:

```bash
cargo run -p gallery-api      # API + WebSocket on :3001
cargo run --release -p gallery-worker
cargo check --workspace
```

Runtime data (SQLite database, uploads, logs) is created under `data/` on first run and is not
tracked in git.
