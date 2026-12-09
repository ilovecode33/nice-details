import { useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import {
  DEFAULT_RADIUS,
  DEFAULT_THEME,
  STORAGE_KEY,
  ThemeContext,
  readSaved,
  readSavedRadius,
  systemPrefersDark,
} from "../hooks/useTheme";
import { RADIUS_PRESETS, RADIUS_SCALES, type RadiusPreset } from "@ilovecode33/ui-tokens";
import type { Theme, ThemeValue } from "@ilovecode33/ui-types";
import { RADIUS_ATTRIBUTE, RADIUS_STORAGE_KEY, THEME_ATTRIBUTE } from "../theme";

export { DEFAULT_RADIUS, DEFAULT_THEME } from "../hooks/useTheme";
export { RADIUS_PRESETS, RADIUS_SCALES, type RadiusPreset };

/**
 * Provides theme and global corner-radius context, applying the saved/default
 * theme (`data-theme`) and radius tier (`data-radius`: `sharp`, `default`, or
 * `rounded`) in a layout effect before paint. Follows OS changes for `system`,
 * and persists preferences to localStorage.
 */
export function ThemeProvider({
  children,
  defaultTheme = DEFAULT_THEME,
  defaultRadius = DEFAULT_RADIUS,
}: {
  children: ReactNode;
  defaultTheme?: Theme;
  /** Global corner-radius tier: `sharp` (0px), `default`, or `rounded` (larger). */
  defaultRadius?: RadiusPreset;
}) {
  const [theme, setThemeState] = useState<Theme>(() => readSaved(defaultTheme));
  const [radius, setRadiusState] = useState<RadiusPreset>(() => readSavedRadius(defaultRadius));
  const [systemDark, setSystemDark] = useState(systemPrefersDark);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => setSystemDark(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const resolved: "light" | "dark" = theme === "system" ? (systemDark ? "dark" : "light") : theme;

  // Layout effect: commit the attribute before the browser paints. A passive
  // effect would leave one light frame on every full page load in dark mode.
  useLayoutEffect(() => {
    document.documentElement.setAttribute(THEME_ATTRIBUTE, theme);
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  useLayoutEffect(() => {
    document.documentElement.setAttribute(RADIUS_ATTRIBUTE, radius);
    try {
      localStorage.setItem(RADIUS_STORAGE_KEY, radius);
    } catch {
      /* ignore */
    }
  }, [radius]);

  const value = useMemo<ThemeValue>(
    () => ({ theme, setTheme: setThemeState, resolved, radius, setRadius: setRadiusState }),
    [theme, resolved, radius],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
