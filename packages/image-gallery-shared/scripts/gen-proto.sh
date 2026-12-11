#!/usr/bin/env bash
# Regenerate TypeScript types from proto/gallery.proto into src/gallery.ts.
# The Rust side regenerates automatically at build time
# (see apps/image-gallery-api/crates/shared/build.rs).
set -euo pipefail
cd "$(dirname "$0")/.."

PROTOC=$(find "$HOME/.cargo/registry/src" -path "*protoc-bin-vendored-macos-aarch_64*/bin/protoc" -type f 2>/dev/null | head -1)
if [ -z "$PROTOC" ]; then
  PROTOC=$(find "$HOME/.cargo/registry/src" -path "*protoc-bin-vendored-linux-x86_64*/bin/protoc" -type f 2>/dev/null | head -1)
fi
if [ -z "$PROTOC" ]; then
  echo "protoc not found. Run 'cargo build -p gallery-shared' first to fetch the vendored protoc." >&2
  exit 1
fi

# ts-proto's plugin binary is a node shim; point node at bun when node is absent.
SHIM=$(mktemp -d)
printf '#!/bin/sh\nexec bun "$@"\n' > "$SHIM/node"
chmod +x "$SHIM/node"
PATH="$SHIM:$PATH" "$PROTOC" \
  --plugin=protoc-gen-ts_proto=./node_modules/.bin/protoc-gen-ts_proto \
  --ts_proto_out=src \
  --ts_proto_opt=outputServices=false,esModuleInterop=true,useOptionals=messages \
  --proto_path=proto \
  proto/gallery.proto
echo "Generated src/gallery.ts from proto/gallery.proto"
