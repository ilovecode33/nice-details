import type { Accent, Palette } from "./accents";

/** Identifier for the user-generated personalized accent palette. */
export const CUSTOM_ACCENT = "custom" as const;

/** Any selectable accent option: one of the five built-in presets or `"custom"`. */
export type AccentChoice = Accent | typeof CUSTOM_ACCENT;

/** Persisted schema version for custom accent settings. */
export const CUSTOM_ACCENT_VERSION = 1 as const;

interface Rgb {
  r: number;
  g: number;
  b: number;
}

const LIGHT_BG_LUMINANCE = 0.935;
const DARK_BG_LUMINANCE = 0.0067;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function normalizeHue(hue: number): number {
  const finite = Number.isFinite(hue) ? hue : 0;
  return ((Math.round(finite) % 360) + 360) % 360;
}

function hslToRgb(h: number, sPercent: number, lPercent: number): Rgb {
  const s = clamp(sPercent, 0, 100) / 100;
  const l = clamp(lPercent, 0, 100) / 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;

  let r1 = 0;
  let g1 = 0;
  let b1 = 0;
  if (h < 60) [r1, g1, b1] = [c, x, 0];
  else if (h < 120) [r1, g1, b1] = [x, c, 0];
  else if (h < 180) [r1, g1, b1] = [0, c, x];
  else if (h < 240) [r1, g1, b1] = [0, x, c];
  else if (h < 300) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];

  return {
    r: Math.round((r1 + m) * 255),
    g: Math.round((g1 + m) * 255),
    b: Math.round((b1 + m) * 255),
  };
}

function toHexByte(channel: number): string {
  return clamp(Math.round(channel), 0, 255).toString(16).padStart(2, "0");
}

function rgbToHex({ r, g, b }: Rgb): string {
  return `#${toHexByte(r)}${toHexByte(g)}${toHexByte(b)}`;
}

function linearChannel(channel: number): number {
  const v = channel / 255;
  return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

/** WCAG 2.1 relative luminance for an RGB triple. */
export function relativeLuminance({ r, g, b }: Rgb): number {
  return 0.2126 * linearChannel(r) + 0.7152 * linearChannel(g) + 0.0722 * linearChannel(b);
}

/** WCAG 2.1 contrast ratio between two relative luminances. */
export function contrastRatio(lumA: number, lumB: number): number {
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

function pickLightAccentRgb(hue: number, saturation: number): Rgb {
  let rgb = hslToRgb(hue, saturation, 42);
  for (let lightness = 42; lightness >= 16; lightness -= 1) {
    rgb = hslToRgb(hue, saturation, lightness);
    const lum = relativeLuminance(rgb);
    if (contrastRatio(lum, 1) >= 4.7 && contrastRatio(lum, LIGHT_BG_LUMINANCE) >= 4.55) {
      return rgb;
    }
  }
  return rgb;
}

function pickDarkAccentRgb(hue: number, saturation: number): { accent: Rgb; ink: Rgb } {
  const darkSat = clamp(saturation + 10, 48, 92);
  const ink = hslToRgb(hue, 45, 9);
  const inkLum = relativeLuminance(ink);
  let accent = hslToRgb(hue, darkSat, 72);
  for (let lightness = 70; lightness <= 86; lightness += 1) {
    accent = hslToRgb(hue, darkSat, lightness);
    const lum = relativeLuminance(accent);
    if (contrastRatio(lum, DARK_BG_LUMINANCE) >= 7.0 && contrastRatio(lum, inkLum) >= 6.5) {
      return { accent, ink };
    }
  }
  return { accent, ink };
}

/**
 * Generates accessible light and dark accent palettes from a hue (0-359) and saturation (32-92).
 * Lightness is tuned automatically so both foreground-on-accent and accent-on-surface meet WCAG AA.
 */
export function buildCustomAccentPalette(
  rawHue: number,
  rawSaturation: number,
): Record<"light" | "dark", Palette> {
  const hue = normalizeHue(rawHue);
  const saturation = clamp(Math.round(Number.isFinite(rawSaturation) ? rawSaturation : 68), 32, 92);

  const lightRgb = pickLightAccentRgb(hue, saturation);
  const darkPair = pickDarkAccentRgb(hue, saturation);

  return {
    light: {
      accent: rgbToHex(lightRgb),
      ink: "#ffffff",
      soft: `rgba(${lightRgb.r},${lightRgb.g},${lightRgb.b},0.12)`,
      glow: `rgba(${lightRgb.r},${lightRgb.g},${lightRgb.b},0.4)`,
      tint: `rgba(${lightRgb.r},${lightRgb.g},${lightRgb.b},0.08)`,
    },
    dark: {
      accent: rgbToHex(darkPair.accent),
      ink: rgbToHex(darkPair.ink),
      soft: `rgba(${darkPair.accent.r},${darkPair.accent.g},${darkPair.accent.b},0.16)`,
      glow: `rgba(${darkPair.accent.r},${darkPair.accent.g},${darkPair.accent.b},0.52)`,
      tint: `rgba(${darkPair.accent.r},${darkPair.accent.g},${darkPair.accent.b},0.07)`,
    },
  };
}
