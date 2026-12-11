/** Minimal WebP sniffing: magic check plus canvas dimensions for VP8/VP8L/VP8X. */

function ascii(bytes: Uint8Array, start: number, length: number): string {
  return String.fromCharCode(...bytes.subarray(start, start + length));
}

export function isWebP(bytes: Uint8Array): boolean {
  return bytes.length >= 12 && ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 4) === "WEBP";
}

export function webpDimensions(bytes: Uint8Array): { width: number; height: number } | null {
  if (!isWebP(bytes) || bytes.length < 21) return null;
  const kind = ascii(bytes, 12, 4);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (kind === "VP8X") {
    // Canvas width/height minus one, 24-bit little-endian at offsets 24 and 27.
    const width = view.getUint8(24) | (view.getUint8(25) << 8) | (view.getUint8(26) << 16);
    const height = view.getUint8(27) | (view.getUint8(28) << 8) | (view.getUint8(29) << 16);
    return { width: width + 1, height: height + 1 };
  }
  if (kind === "VP8L") {
    // After the 0x2f signature byte at offset 20: 14 bits width-1, then
    // 14 bits height-1, packed little-endian from offset 21.
    const bits = view.getUint32(21, true);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  if (kind === "VP8 ") {
    // Lossy: 14-bit dimensions at offsets 26 and 28, after the 9d 01 2a start code.
    if (bytes.length < 30) return null;
    return {
      width: view.getUint16(26, true) & 0x3fff,
      height: view.getUint16(28, true) & 0x3fff,
    };
  }
  return null;
}
