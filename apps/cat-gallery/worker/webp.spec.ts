import { describe, expect, it } from "vitest";
import { isWebP, webpDimensions } from "./webp";

function buffer(kind: string, fill: (view: DataView, bytes: Uint8Array) => void): Uint8Array {
  const bytes = new Uint8Array(40);
  const put = (text: string, offset: number) => {
    for (let i = 0; i < text.length; i++) bytes[offset + i] = text.charCodeAt(i);
  };
  put("RIFF", 0);
  put("WEBP", 8);
  put(kind, 12);
  fill(new DataView(bytes.buffer), bytes);
  return bytes;
}

describe("webp sniffing", () => {
  it("reads VP8X canvas dimensions (stored minus one)", () => {
    const bytes = buffer("VP8X", (view) => {
      view.setUint8(24, (640 - 1) & 0xff);
      view.setUint8(25, ((640 - 1) >> 8) & 0xff);
      view.setUint8(26, ((640 - 1) >> 16) & 0xff);
      view.setUint8(27, (480 - 1) & 0xff);
      view.setUint8(28, ((480 - 1) >> 8) & 0xff);
    });
    expect(isWebP(bytes)).toBe(true);
    expect(webpDimensions(bytes)).toEqual({ width: 640, height: 480 });
  });

  it("reads VP8L dimensions packed as 14-bit fields", () => {
    const bytes = buffer("VP8L", (view, data) => {
      data[20] = 0x2f;
      view.setUint32(21, (1600 - 1) | ((1200 - 1) << 14), true);
    });
    expect(webpDimensions(bytes)).toEqual({ width: 1600, height: 1200 });
  });

  it("reads lossy VP8 dimensions masking the scale bits", () => {
    const bytes = buffer("VP8 ", (view) => {
      view.setUint16(26, 1280 | 0x4000, true);
      view.setUint16(28, 960, true);
    });
    expect(webpDimensions(bytes)).toEqual({ width: 1280, height: 960 });
  });

  it("rejects non-WebP bytes", () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(isWebP(jpeg)).toBe(false);
    expect(webpDimensions(jpeg)).toBeNull();
  });
});
