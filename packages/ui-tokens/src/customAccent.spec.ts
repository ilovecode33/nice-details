import { describe, expect, test } from "vitest";
import {
  CUSTOM_ACCENT,
  CUSTOM_ACCENT_VERSION,
  buildCustomAccentPalette,
  contrastRatio,
  relativeLuminance,
} from "./customAccent";

describe("relativeLuminance", () => {
  test("black has zero luminance and white has luminance one", () => {
    expect(relativeLuminance({ r: 0, g: 0, b: 0 })).toBe(0);
    expect(relativeLuminance({ r: 255, g: 255, b: 255 })).toBeCloseTo(1, 10);
  });

  test("mid-gray luminance is between black and white and monotonic", () => {
    const dark = relativeLuminance({ r: 64, g: 64, b: 64 });
    const mid = relativeLuminance({ r: 128, g: 128, b: 128 });
    const light = relativeLuminance({ r: 192, g: 192, b: 192 });
    expect(dark).toBeGreaterThan(0);
    expect(dark).toBeLessThan(mid);
    expect(mid).toBeLessThan(light);
    expect(light).toBeLessThan(1);
  });

  test("green contributes more than red or blue at equal intensity", () => {
    const r = relativeLuminance({ r: 255, g: 0, b: 0 });
    const g = relativeLuminance({ r: 0, g: 255, b: 0 });
    const b = relativeLuminance({ r: 0, g: 0, b: 255 });
    expect(g).toBeGreaterThan(r);
    expect(r).toBeGreaterThan(b);
  });
});

describe("contrastRatio", () => {
  test("identical luminances give a ratio of one", () => {
    expect(contrastRatio(0.5, 0.5)).toBe(1);
    expect(contrastRatio(0, 0)).toBe(1);
  });

  test("black against white gives the maximum ratio of 21", () => {
    expect(contrastRatio(1, 0)).toBeCloseTo(21, 10);
  });

  test("is symmetric and always at least one", () => {
    expect(contrastRatio(0.2, 0.8)).toBe(contrastRatio(0.8, 0.2));
    expect(contrastRatio(0.2, 0.8)).toBeGreaterThan(1);
    expect(contrastRatio(0.8, 0.2)).toBeGreaterThanOrEqual(1);
  });
});

describe("buildCustomAccentPalette", () => {
  test("returns light and dark palettes with hex accents and rgba soft/glow/tint", () => {
    const palette = buildCustomAccentPalette(210, 72);
    for (const mode of ["light", "dark"] as const) {
      expect(palette[mode].accent).toMatch(/^#[0-9a-f]{6}$/);
      expect(palette[mode].ink).toMatch(/^#[0-9a-f]{6}$/);
      expect(palette[mode].soft).toMatch(/^rgba\(\d+,\d+,\d+,[\d.]+\)$/);
      expect(palette[mode].glow).toMatch(/^rgba\(\d+,\d+,\d+,[\d.]+\)$/);
      expect(palette[mode].tint).toMatch(/^rgba\(\d+,\d+,\d+,[\d.]+\)$/);
    }
    expect(palette.light.ink).toBe("#ffffff");
  });

  test("is deterministic for the same inputs", () => {
    expect(buildCustomAccentPalette(14, 74)).toEqual(buildCustomAccentPalette(14, 74));
  });

  test("wraps hues outside 0-359", () => {
    expect(buildCustomAccentPalette(360, 60)).toEqual(buildCustomAccentPalette(0, 60));
    expect(buildCustomAccentPalette(-10, 60)).toEqual(buildCustomAccentPalette(350, 60));
    expect(buildCustomAccentPalette(720 + 210, 60)).toEqual(buildCustomAccentPalette(210, 60));
  });

  test("clamps saturation to 32-92 and tolerates non-finite input", () => {
    expect(buildCustomAccentPalette(210, 0)).toEqual(buildCustomAccentPalette(210, 32));
    expect(buildCustomAccentPalette(210, 999)).toEqual(buildCustomAccentPalette(210, 92));
    expect(buildCustomAccentPalette(210, Number.NaN)).toEqual(buildCustomAccentPalette(210, 68));
    expect(buildCustomAccentPalette(Number.NaN, 60)).toEqual(buildCustomAccentPalette(0, 60));
  });

  test("different hues produce different accents", () => {
    expect(buildCustomAccentPalette(0, 70).light.accent).not.toBe(
      buildCustomAccentPalette(180, 70).light.accent,
    );
  });

  test("exposes the custom accent identifier and schema version", () => {
    expect(CUSTOM_ACCENT).toBe("custom");
    expect(CUSTOM_ACCENT_VERSION).toBe(1);
  });
});
