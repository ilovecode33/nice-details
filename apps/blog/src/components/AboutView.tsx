import { AccentSwitcher, Card, Select, ThemeSwitcher, useLocale } from "@ilovecode33/ui";
import { LOCALES, LOCALE_NAMES } from "../i18n";
import { PageHeader } from "./PageHeader";
import styles from "./AboutView.module.css";

const APP_VERSION = import.meta.env.PUBLIC_APP_VERSION ?? "0.0.0";

/** Personal blog About page exposing language, theme, accent, and build version controls. */
export function AboutView() {
  const { locale, setLocale, t } = useLocale();
  return (
    <article>
      <PageHeader badge={t("about.badge")} title={t("about.title")} subtitle={t("about.body")} />
      <div className={styles.aboutCards}>
        <Card title={t("preferences.title")}>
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
                    custom: t("accent.custom"),
                    builder: {
                      title: t("accent.builder.title"),
                      existingTitle: t("accent.builder.existingTitle"),
                      existingMessage: t("accent.builder.existingMessage"),
                      useCurrent: t("accent.builder.useCurrent"),
                      regenerate: t("accent.builder.regenerate"),
                      hint: t("accent.builder.hint"),
                      momentLabel: t("accent.builder.momentLabel"),
                      momentDawn: t("accent.builder.momentDawn"),
                      momentCoast: t("accent.builder.momentCoast"),
                      momentForest: t("accent.builder.momentForest"),
                      momentTwilight: t("accent.builder.momentTwilight"),
                      momentGolden: t("accent.builder.momentGolden"),
                      energyLabel: t("accent.builder.energyLabel"),
                      energyCalm: t("accent.builder.energyCalm"),
                      energyBalanced: t("accent.builder.energyBalanced"),
                      energyVivid: t("accent.builder.energyVivid"),
                      toneLabel: t("accent.builder.toneLabel"),
                      toneWarm: t("accent.builder.toneWarm"),
                      toneNeutral: t("accent.builder.toneNeutral"),
                      toneCool: t("accent.builder.toneCool"),
                      focusLabel: t("accent.builder.focusLabel"),
                      focusDeep: t("accent.builder.focusDeep"),
                      focusFresh: t("accent.builder.focusFresh"),
                      focusBold: t("accent.builder.focusBold"),
                      previewHeading: t("accent.builder.previewHeading"),
                      previewLight: t("accent.builder.previewLight"),
                      previewDark: t("accent.builder.previewDark"),
                      previewSampleButton: t("accent.builder.previewSampleButton"),
                      previewSampleBadge: t("accent.builder.previewSampleBadge"),
                      generate: t("accent.builder.generate"),
                      previous: t("accent.builder.previous"),
                      next: t("accent.builder.next"),
                      stepsLabel: t("accent.builder.stepsLabel"),
                      stepOf: t("accent.builder.stepOf"),
                      backToQuestions: t("accent.builder.backToQuestions"),
                      confirm: t("accent.builder.confirm"),
                      cancel: t("accent.builder.cancel"),
                      close: t("accent.builder.close"),
                    },
                  }}
                />
              </div>
            </div>
          </div>
        </Card>
        <Card title={t("about.infoTitle")}>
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
