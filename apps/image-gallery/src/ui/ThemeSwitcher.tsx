import { ThemeSwitcher as LibraryThemeSwitcher } from "@ilovecode33/ui";
import { useI18n } from "../i18n/I18nContext";

/** Three-state appearance picker with this app's translated labels. */
export function ThemeSwitcher() {
  const { t } = useI18n();
  return (
    <LibraryThemeSwitcher
      labels={{
        group: t("theme.label"),
        system: t("theme.system"),
        light: t("theme.light"),
        dark: t("theme.dark"),
      }}
    />
  );
}
