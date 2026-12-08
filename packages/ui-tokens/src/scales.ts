/** Colors of the translucent material used by floating surfaces. */
export interface Glass {
  fill: string;
  stroke: string;
  highlight: string;
  shadow: string;
}

/** Translucent material for surfaces that float above content. */
export const GLASS: Record<"light" | "dark", Glass> = {
  light: {
    fill: "rgba(255,255,255,0.52)",
    stroke: "rgba(255,255,255,0.82)",
    highlight: "rgba(255,255,255,0.92)",
    shadow: "0 8px 32px rgba(15,23,42,0.16)",
  },
  dark: {
    fill: "rgba(24,26,34,0.52)",
    stroke: "rgba(255,255,255,0.14)",
    highlight: "rgba(255,255,255,0.24)",
    shadow: "0 10px 36px rgba(0,0,0,0.48)",
  },
};

/** Backdrop-filter metrics shared by the CSS and Swift generators. */
export const GLASS_METRICS = {
  blur: "20px",
  saturate: "180%",
} as const;

/** CSS variable name for each glass material key. */
export const GLASS_VARS: Record<keyof Glass, string> = {
  fill: "--glass-fill",
  stroke: "--glass-stroke",
  highlight: "--glass-highlight",
  shadow: "--glass-shadow",
};

/** Map a glass material's keys to their CSS variable names. */
export function glassEntries(mode: "light" | "dark"): Array<[string, string]> {
  return Object.entries(GLASS[mode]).map(
    ([key, value]) => [GLASS_VARS[key as keyof Glass], value] as [string, string],
  );
}

/* ── Scales ──────────────────────────────────────────────────────────────── */

/** Spacing scale tokens (s1..s8). */
export const SPACING = {
  s1: "4px",
  s2: "8px",
  s3: "12px",
  s4: "16px",
  s5: "20px",
  s6: "24px",
  s8: "32px",
} as const;

/** Supported global corner-radius presets (`sharp`, `default`, `rounded`). */
export const RADIUS_PRESETS = ["sharp", "default", "rounded"] as const;

export type RadiusPreset = (typeof RADIUS_PRESETS)[number];

export const DEFAULT_RADIUS_PRESET: RadiusPreset = "default";

/** Three-tier corner-radius scales (circular pill tokens stay `999px` across all presets). */
export const RADIUS_SCALES = {
  sharp: {
    xs: "0px",
    sm: "0px",
    md: "0px",
    lg: "0px",
    pill: "999px",
  },
  default: {
    xs: "6px",
    sm: "10px",
    md: "14px",
    lg: "20px",
    pill: "999px",
  },
  rounded: {
    xs: "10px",
    sm: "16px",
    md: "22px",
    lg: "28px",
    pill: "999px",
  },
} as const satisfies Record<
  RadiusPreset,
  { xs: string; sm: string; md: string; lg: string; pill: string }
>;

/** Default corner-radius scale tokens. */
export const RADII = RADIUS_SCALES.default;

/** Font stacks and type-size tokens. */
export const TYPOGRAPHY = {
  font: "'SF Pro Display', -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', sans-serif",
  fontMono: "ui-monospace, SFMono-Regular, Menlo, monospace",
  xs: "11px",
  sm: "12.5px",
  base: "14px",
  lg: "17px",
  xl: "22px",
} as const;

/** Easing, duration and drag/spring/morph tuning tokens. */
export const MOTION = {
  ease: "cubic-bezier(0.32, 0.72, 0, 1)",
  duration: "0.2s",
  /** Resistance limit in px; drag asymptotically approaches it. */
  deformShift: "18px",
  /** Axis stretch applied at full drag. */
  deformStretch: "10px",
  /** Perpendicular squash in px, independent of element size. */
  deformSquash: "5px",
  /** Scale applied at full drag. */
  deformScale: "0.96",
  /** Spring-back timing for release. */
  springDuration: "0.22s",
  springEase: "cubic-bezier(0.16, 1.45, 0.3, 1)",
  /** Timing for layout morphs — surfaces that change size or position. */
  morphDuration: "0.26s",
  morphEase: "cubic-bezier(0.4, 0, 0.2, 1)",
} as const;

/** Minimum target size for interactive elements, in CSS pixels. */
export const TOUCH = "44px";

/** env() safe-area inset tokens for each screen edge. */
export const SAFE_AREA = {
  top: "env(safe-area-inset-top, 0px)",
  bottom: "env(safe-area-inset-bottom, 0px)",
  left: "env(safe-area-inset-left, 0px)",
  right: "env(safe-area-inset-right, 0px)",
} as const;
