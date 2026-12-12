import { describe, expect, it } from "vitest";
import {
  estimatedBase64Bytes,
  MAX_SOURCE_BYTES,
  MAX_SOURCE_PIXELS,
  MAX_UPLOAD_BYTES,
  MAX_UPLOAD_PIXELS,
  MAX_UPLOAD_WIDTH,
  payloadAdmissionError,
  sourceAdmissionError,
  THUMB_MAX_WIDTH,
  uploadDimensionError,
  uploadVariantName,
  WALL_MAX_WIDTH,
} from "./mcpAdmission";

describe("estimatedBase64Bytes", () => {
  it("counts decoded bytes incl. padding correction", () => {
    expect(estimatedBase64Bytes("")).toBe(0);
    expect(estimatedBase64Bytes("QQ==")).toBe(1);
    expect(estimatedBase64Bytes("QUE=")).toBe(2);
    expect(estimatedBase64Bytes("QUFB")).toBe(3);
  });
});

describe("sourceAdmissionError (local compression input)", () => {
  it("admits at-limit sources", () => {
    expect(sourceAdmissionError({ bytes: MAX_SOURCE_BYTES, width: 8000, height: 8000 })).toBeNull(); // 64 MP exactly
  });

  it("rejects one byte over the source-size limit", () => {
    const error = sourceAdmissionError({ bytes: MAX_SOURCE_BYTES + 1, width: 100, height: 100 });
    expect(error).toContain("local compression limit");
  });

  it("rejects one pixel over the source-pixel limit", () => {
    const error = sourceAdmissionError({
      bytes: 1024,
      width: MAX_SOURCE_PIXELS + 1,
      height: 1,
    });
    expect(error).toContain("64 MP");
  });
});

describe("payloadAdmissionError (single-artifact size)", () => {
  it("admits an artifact exactly at the decoded-size limit", () => {
    // Base64 length whose decoded size is exactly MAX_UPLOAD_BYTES:
    // floor(len * 3 / 4) - 2 (padding) === MAX_UPLOAD_BYTES.
    const len = Math.ceil(((MAX_UPLOAD_BYTES + 2) * 4) / 3);
    const data = "A".repeat(len - 2) + "==";
    expect(estimatedBase64Bytes(data)).toBe(MAX_UPLOAD_BYTES);
    expect(payloadAdmissionError({ name: "image", data, maxBytes: MAX_UPLOAD_BYTES })).toBeNull();
  });

  it("rejects an artifact one decoded byte over the limit, before decoding", () => {
    const len = Math.ceil(((MAX_UPLOAD_BYTES + 3) * 4) / 3);
    const data = "A".repeat(len - 2) + "==";
    expect(estimatedBase64Bytes(data)).toBeGreaterThan(MAX_UPLOAD_BYTES);
    const error = payloadAdmissionError({
      name: "image",
      data,
      maxBytes: MAX_UPLOAD_BYTES,
    });
    expect(error).toContain("image");
    expect(error).toContain("admission limit");
    expect(error).toContain("2 MiB");
  });
});

describe("uploadDimensionError (single-artifact dimensions)", () => {
  it("admits small images (no minimum width) through the maximum at the pixel cap", () => {
    expect(uploadDimensionError({ width: 1, height: 1 })).toBeNull();
    expect(uploadDimensionError({ width: 320, height: 240 })).toBeNull();
    expect(uploadDimensionError({ width: MAX_UPLOAD_WIDTH, height: 3600 })).toBeNull(); // 8.64 MP exactly
    expect(MAX_UPLOAD_PIXELS).toBe(2400 * 3600);
  });

  it("rejects above-maximum width", () => {
    const error = uploadDimensionError({ width: MAX_UPLOAD_WIDTH + 1, height: 100 });
    expect(error).toContain(`${MAX_UPLOAD_WIDTH}px`);
  });

  it("rejects over the pixel cap even at admitted width", () => {
    const error = uploadDimensionError({ width: MAX_UPLOAD_WIDTH, height: 3601 });
    expect(error).toContain("MP");
  });

  it("rejects zero dimensions", () => {
    expect(uploadDimensionError({ width: 0, height: 100 })).toContain("unreadable");
  });
});

describe("uploadVariantName", () => {
  it("maps width bands to thumb/wall/full", () => {
    expect(uploadVariantName(320)).toBe("thumb");
    expect(uploadVariantName(THUMB_MAX_WIDTH)).toBe("thumb");
    expect(uploadVariantName(THUMB_MAX_WIDTH + 1)).toBe("wall");
    expect(uploadVariantName(WALL_MAX_WIDTH)).toBe("wall");
    expect(uploadVariantName(WALL_MAX_WIDTH + 1)).toBe("full");
    expect(uploadVariantName(MAX_UPLOAD_WIDTH)).toBe("full");
  });
});
