import { useLocale } from "@ilovecode33/ui";

export const LOCALES = ["en", "zh-TW", "de"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

export const LOCALE_NAMES: Record<Locale, string> = {
  en: "English",
  "zh-TW": "繁體中文",
  de: "Deutsch",
};

/** BCP-47 locales used for Intl date and number formatting. */
export const INTL_LOCALES: Record<Locale, string> = {
  en: "en-US",
  "zh-TW": "zh-TW",
  de: "de-DE",
};
import { de } from "./de";
import { en } from "./en";
import { zhTW } from "./zh-TW";

export const DICTIONARIES: Record<Locale, Record<string, string>> = {
  en,
  "zh-TW": zhTW,
  de,
};

/** Replaces `{name}` placeholders, leaving unknown placeholders untouched. */
export function interpolate(template: string, params?: Record<string, string | number>): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in params ? String(params[key]) : match,
  );
}

/** Locale-aware translator with simple interpolation. */
export function useOkrI18n() {
  const { locale, setLocale, t } = useLocale();
  const current = (LOCALES.includes(locale as Locale) ? locale : DEFAULT_LOCALE) as Locale;

  return {
    locale: current,
    setLocale,
    intlLocale: INTL_LOCALES[current],
    t: (key: string, params?: Record<string, string | number>) => interpolate(t(key), params),
  };
}
