import { AccentSwitcher as LibraryAccentSwitcher } from "@ilovecode33/ui";
import { useI18n } from "../i18n/I18nContext";

/** Meaning-based accent picker with this app's translated labels. */
export function AccentSwitcher() {
  const { t } = useI18n();
  return (
    <LibraryAccentSwitcher
      labels={{
        group: t("accent.label"),
        warmth: t("accent.warmth"),
        serenity: t("accent.serenity"),
        growth: t("accent.growth"),
        gentle: t("accent.gentle"),
        vitality: t("accent.vitality"),
      }}
    />
  );
}
