import { useLocale } from "@ilovecode33/ui";

export function UseLocaleExample() {
  const { locale, t } = useLocale();

  return <h1 lang={locale}>{t("settings.title")}</h1>;
}
