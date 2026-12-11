/** Theme preferences the editor cycles through, in toggle order. */
export const THEME_PREFS = ["system", "light", "dark"] as const;

export type ThemePref = (typeof THEME_PREFS)[number];

/** Button label shown for each preference. */
export const THEME_LABELS: Record<ThemePref, string> = {
  system: "Theme: System",
  light: "Theme: Light",
  dark: "Theme: Dark",
};

/** Returns the saved preference when it is one of the known values, else `system`. */
export function parseThemePref(saved: string | null): ThemePref {
  return (THEME_PREFS as readonly string[]).includes(saved ?? "") ? (saved as ThemePref) : "system";
}

/** Returns the next preference in the cycle, wrapping after the last one. */
export function nextThemePref(current: ThemePref): ThemePref {
  return THEME_PREFS[(THEME_PREFS.indexOf(current) + 1) % THEME_PREFS.length];
}
