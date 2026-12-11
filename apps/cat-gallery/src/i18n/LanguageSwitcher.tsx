import { useI18n } from "./I18nContext";
import { LOCALES, LOCALE_LABELS } from "./translations";
import { Select } from "@ilovecode33/ui";

/** Compact language picker built from the shared Select component. */
export function LanguageSwitcher() {
  const { locale, setLocale, t } = useI18n();
  return (
    <label data-ui="inline-select" title={t("common.language")}>
      <span aria-hidden="true">🌐</span>
      <Select
        aria-label={t("common.language")}
        value={locale}
        onChange={(e) => setLocale(e.target.value as typeof locale)}
        options={LOCALES.map((l) => ({ value: l, label: LOCALE_LABELS[l] }))}
      />
    </label>
  );
}
