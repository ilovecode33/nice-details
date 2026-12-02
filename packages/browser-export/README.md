# @ilovecode33/browser-export

Zero-dependency browser export helpers for building stored ZIP archives (`createZip`, `crc32`) and
downloading in-memory `Blob`s (`downloadBlob`).

## Exports

- `createZip(entries, now?)` — builds an uncompressed UTF-8 ZIP `Blob` deterministically.
- `crc32(bytes)` — IEEE 802.3 CRC-32 checksum helper.
- `downloadBlob(fileName, blob)` — triggers an `<a download>` flow and revokes the temporary object
  URL cleanly.
- `ZipEntry` — `{ name, content }` archive entry shape.
