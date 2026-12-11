import type { Locale } from "../i18n/translations";
import type { Theme } from "@ilovecode33/ui-types";
import type { Accent } from "@ilovecode33/ui";

/**
 * Single source of truth for first-run defaults.
 * Saved user choices in localStorage always win; these apply only on a fresh
 * install. There is no colour fallback in CSS — the default mood palette is
 * applied here and injected by AccentProvider before first paint.
 */
export const DEFAULT_LOCALE: Locale = "zh-TW";
export const DEFAULT_THEME: Theme = "system";
export const DEFAULT_ACCENT: Accent = "warmth";
