import { de } from "./de";
import { en, type Dictionary } from "./en";
import { zhTW } from "./zh-TW";

export const LOCALES = ["en", "zh-TW", "de"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

export const LOCALE_NAMES: Record<Locale, string> = {
  en: "English",
  "zh-TW": "繁體中文",
  de: "Deutsch",
};

export type { TranslationKey } from "./en";

export const DICTIONARIES: Record<Locale, Dictionary> = {
  en,
  "zh-TW": zhTW,
  de,
};
