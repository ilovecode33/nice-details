import { AccentSwitcher, Badge, Card, Select, ThemeSwitcher, useLocale } from "@ilovecode33/ui";
import { LOCALES, LOCALE_NAMES } from "../i18n";
import styles from "./AboutView.module.css";

const APP_VERSION = import.meta.env.PUBLIC_APP_VERSION ?? "0.0.0";

/** Personal blog About page exposing language, theme, accent, and build version controls. */
export function AboutView() {
  const { locale, setLocale, t } = useLocale();
  return (
    <article>
      <div className={styles.blogPostMeta}>
        <Badge tone="accent">{t("about.badge")}</Badge>
      </div>
      <div className={styles.blogPostContent}>
        <h1>{t("about.title")}</h1>
        <p>{t("about.body")}</p>
      </div>
      <div className={styles.aboutCards}>
        <Card className={styles.settingsCard} title={t("preferences.title")}>
          <div className={styles.settingsList}>
            <div className={styles.settingsRow}>
              <span className={styles.settingsLabel}>{t("language.label")}</span>
              <div className={styles.settingsControl}>
                <Select
                  className={styles.settingsSelect}
                  aria-label={t("language.label")}
                  value={locale}
                  onChange={(event) => setLocale(event.target.value)}
                  options={LOCALES.map((value) => ({
                    value,
                    label: LOCALE_NAMES[value],
                  }))}
                />
              </div>
            </div>
            <div className={styles.settingsRow}>
              <span className={styles.settingsLabel}>{t("theme.group")}</span>
              <div className={styles.settingsControl}>
                <ThemeSwitcher
                  labels={{
                    group: t("theme.group"),
                    system: t("theme.system"),
                    light: t("theme.light"),
                    dark: t("theme.dark"),
                  }}
                />
              </div>
            </div>
            <div className={styles.settingsRow}>
              <span className={styles.settingsLabel}>{t("accent.group")}</span>
              <div className={styles.settingsControl}>
                <AccentSwitcher
                  labels={{
                    group: t("accent.group"),
                    warmth: t("accent.warmth"),
                    serenity: t("accent.serenity"),
                    growth: t("accent.growth"),
                    gentle: t("accent.gentle"),
                    vitality: t("accent.vitality"),
                  }}
                />
              </div>
            </div>
          </div>
        </Card>
        <Card className={styles.settingsCard} title={t("about.infoTitle")}>
          <div className={styles.settingsList}>
            <div className={styles.settingsRow}>
              <span className={styles.settingsLabel}>{t("about.version")}</span>
              <span className={styles.version}>{`v${APP_VERSION}`}</span>
            </div>
          </div>
        </Card>
      </div>
    </article>
  );
}
