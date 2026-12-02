/**
 * Composite tokens written as CSS var()/color-mix() recipes so a runtime
 * accent override still cascades; every renderer receives these values.
 */
export const DERIVED = {
  bgGradient:
    "radial-gradient(1100px 700px at 12% -12%, var(--accent-tint), transparent 60%), radial-gradient(900px 620px at 92% -4%, var(--accent-tint), transparent 55%)",
  iconSm: "16px",
  iconMd: "20px",
  iconLg: "24px",
  zPortal: "1000",
  dockScrollDuration: "0.24s",
  glowDuration: "0.6s",
  glowEase: "ease-out",
  glowSize: "190%",
  glowPeak: "0.65",
  glowSpecular: "#ffffff",
  segThumbFill: "color-mix(in srgb, var(--accent) 34%, transparent)",
  segThumbSolid: "color-mix(in srgb, var(--accent) 55%, var(--bg-elevated))",
  segThumbStroke: "var(--glass-highlight)",
  segThumbInk: "var(--text)",
  segThumbGlow: "var(--accent-glow)",
  segThumbHalo: "color-mix(in srgb, var(--accent) 45%, var(--glass-highlight))",
  btnGlow: "color-mix(in srgb, var(--accent) 60%, transparent)",
  btnGlowSoft: "color-mix(in srgb, var(--accent) 32%, transparent)",
  btnDangerStroke: "var(--glass-highlight)",
  btnDangerGlow: "color-mix(in srgb, var(--danger) 60%, transparent)",
  btnDangerGlowSoft: "color-mix(in srgb, var(--danger) 32%, transparent)",
  glassBackdrop: "blur(var(--glass-blur)) saturate(var(--glass-saturate))",
} as const;

/** CSS variable name for each derived token. */
export const DERIVED_VARS: Record<keyof typeof DERIVED, string> = {
  bgGradient: "--bg-gradient",
  iconSm: "--icon-sm",
  iconMd: "--icon-md",
  iconLg: "--icon-lg",
  zPortal: "--z-portal",
  dockScrollDuration: "--dock-scroll-dur",
  glowDuration: "--glow-dur",
  glowEase: "--glow-ease",
  glowSize: "--glow-size",
  glowPeak: "--glow-peak",
  glowSpecular: "--glow-specular",
  segThumbFill: "--seg-thumb-fill",
  segThumbSolid: "--seg-thumb-solid",
  segThumbStroke: "--seg-thumb-stroke",
  segThumbInk: "--seg-thumb-ink",
  segThumbGlow: "--seg-thumb-glow",
  segThumbHalo: "--seg-thumb-halo",
  btnGlow: "--btn-glow",
  btnGlowSoft: "--btn-glow-soft",
  btnDangerStroke: "--btn-danger-stroke",
  btnDangerGlow: "--btn-danger-glow",
  btnDangerGlowSoft: "--btn-danger-glow-soft",
  glassBackdrop: "--glass-backdrop",
};

/** A white edge vanishes on a near-white light track; use the accent instead. */
export const DERIVED_LIGHT = {
  segThumbStroke: "color-mix(in srgb, var(--accent) 55%, transparent)",
  btnDangerStroke: "color-mix(in srgb, var(--danger) 55%, transparent)",
} as const;

/** CSS variable names for the light-theme derived overrides. */
export const DERIVED_LIGHT_VARS: Record<keyof typeof DERIVED_LIGHT, string> = {
  segThumbStroke: "--seg-thumb-stroke",
  btnDangerStroke: "--btn-danger-stroke",
};

/** Map derived token keys to their CSS variable names. */
export function derivedEntries(): Array<[string, string]> {
  return Object.entries(DERIVED).map(
    ([key, value]) => [DERIVED_VARS[key as keyof typeof DERIVED], value] as [string, string],
  );
}

/** Map light-theme derived override keys to their CSS variable names. */
export function derivedLightEntries(): Array<[string, string]> {
  return Object.entries(DERIVED_LIGHT).map(
    ([key, value]) =>
      [DERIVED_LIGHT_VARS[key as keyof typeof DERIVED_LIGHT], value] as [string, string],
  );
}
