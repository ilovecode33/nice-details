import { z } from "zod";
import { createContext, useContext } from "react";
import { DEFAULT_RADIUS_PRESET, RADIUS_PRESETS, type RadiusPreset } from "@ilovecode33/ui-tokens";
import type { Theme, ThemeValue } from "@ilovecode33/ui-types";
import { RADIUS_STORAGE_KEY, THEME_STORAGE_KEY } from "../theme";

export const ThemeSchema = z.enum(["system", "light", "dark"]) satisfies z.ZodType<Theme>;

export const RadiusPresetSchema = z.enum(RADIUS_PRESETS) satisfies z.ZodType<RadiusPreset>;

export const DEFAULT_THEME: z.infer<typeof ThemeSchema> = "system";

export const DEFAULT_RADIUS: RadiusPreset = DEFAULT_RADIUS_PRESET;

export const STORAGE_KEY = THEME_STORAGE_KEY;

export const ThemeContext = createContext<ThemeValue | null>(null);

/**
 * Check `prefers-color-scheme: dark` once at call time via `matchMedia`.
 * Returns false when `window` is unavailable (server rendering).
 */
export function systemPrefersDark(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches;
}

/**
 * Read `gallery.theme` from `localStorage`, accepting only `light`, `dark`, or
 * `system`. Missing, invalid, or inaccessible storage falls back to
 * `defaultTheme`; no preference is detected from the OS here.
 */
export function readSaved(defaultTheme: Theme): Theme {
  try {
    const parsed = ThemeSchema.safeParse(localStorage.getItem(STORAGE_KEY));
    if (parsed.success) return parsed.data;
  } catch {
    /* storage unavailable */
  }
  return defaultTheme;
}

/**
 * Read `gallery.radius` from `localStorage`, accepting only `sharp`, `default`,
 * or `rounded`. Missing, invalid, or inaccessible storage falls back to
 * `defaultRadius`.
 */
export function readSavedRadius(defaultRadius: RadiusPreset): RadiusPreset {
  try {
    const parsed = RadiusPresetSchema.safeParse(localStorage.getItem(RADIUS_STORAGE_KEY));
    if (parsed.success) return parsed.data;
  } catch {
    /* storage unavailable */
  }
  return defaultRadius;
}

/**
 * Return the theme context: `theme`, the resolved `light`/`dark` value,
 * `setTheme`, and the global corner-radius preset (`radius` / `setRadius`).
 * Throws when used outside `<ThemeProvider>`.
 */
export function useTheme(): ThemeValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within <ThemeProvider>");
  return ctx;
}
