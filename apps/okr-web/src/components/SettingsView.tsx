import { useEffect, useState } from "react";
import {
  AccentSwitcher,
  Badge,
  Button,
  Card,
  Select,
  TextInput,
  ThemeSwitcher,
} from "@ilovecode33/ui";
import type { HistoryEntry } from "@ilovecode33/okr-shared";
import { isNewerVersion, type useAppUpdate, type useInstallPrompt } from "@ilovecode33/app-updates";
import { Check, Download, History, MonitorDown, RotateCcw } from "lucide-react";
import { LOCALES, LOCALE_NAMES, useOkrI18n } from "../i18n";
import { DocumentPage } from "./DocumentPage";
import styles from "./SettingsView.module.css";

/** Sub-screens inside Settings. */
export type SettingsSubpage = "home" | "privacy" | "help" | "openSource";

export interface SettingsViewProps {
  subpage: SettingsSubpage;
  onChangeSubpage: (next: SettingsSubpage) => void;
  sharedName: string;
  onSaveUserName: (draft: string) => string;
  appVersion: string;
  buildTime: string | null;
  install: ReturnType<typeof useInstallPrompt>;
  appUpdate: ReturnType<typeof useAppUpdate>;
  onExportBackup: () => void;
  history?: readonly HistoryEntry[];
  onSaveSnapshot?: () => void;
  onRestoreHistory?: (entry: HistoryEntry) => void;
}

/** Formats the localized update-check status line using early returns. */
function formatUpdateStatus(
  appUpdate: ReturnType<typeof useAppUpdate>,
  appVersion: string,
  t: ReturnType<typeof useOkrI18n>["t"],
): string {
  if (appUpdate.checking) return t("settings.updateChecking");
  if (appUpdate.updateReady) {
    if (appUpdate.latestVersion && isNewerVersion(appUpdate.latestVersion, appVersion)) {
      return t("settings.updateAvailable", { version: appUpdate.latestVersion });
    }
    return t("settings.updateReady");
  }
  if (appUpdate.checkFailed) {
    return appUpdate.latestVersion
      ? t("settings.updateLastKnown", { version: appUpdate.latestVersion })
      : t("settings.updateFailed");
  }
  return appUpdate.latestVersion
    ? t("settings.updateCurrent", { version: appUpdate.latestVersion })
    : t("settings.updateHint");
}

/** Displays profile, appearance, install, update, legal documents, and backup settings. */
export function SettingsView({
  subpage,
  onChangeSubpage,
  sharedName,
  onSaveUserName,
  appVersion,
  buildTime,
  install,
  appUpdate,
  onExportBackup,
  history = [],
  onSaveSnapshot,
  onRestoreHistory,
}: SettingsViewProps) {
  const { locale, intlLocale, setLocale, t } = useOkrI18n();
  const [nameDraft, setNameDraft] = useState(sharedName);

  useEffect(() => {
    setNameDraft(sharedName);
  }, [sharedName]);

  function handleSaveName() {
    setNameDraft(onSaveUserName(nameDraft));
  }

  return (
    <div className={styles.settings}>
      {subpage === "home" ? (
        <>
          <Card title={t("settings.profile")}>
            <div className={styles.settingsList}>
              <div className={styles.settingsRow}>
                <span className={styles.settingsLabel}>{t("settings.userName")}</span>
                <div className={styles.settingsControl}>
                  <TextInput
                    className={styles.settingsSelect}
                    aria-label={t("settings.userName")}
                    value={nameDraft}
                    maxLength={40}
                    placeholder={t("settings.userNamePlaceholder")}
                    onChange={(event) => setNameDraft(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") handleSaveName();
                    }}
                  />
                  <Button
                    variant="secondary"
                    onClick={handleSaveName}
                    disabled={nameDraft.trim() === sharedName}
                  >
                    {t("common.save")}
                  </Button>
                </div>
              </div>
              <p className={styles.settingsHint}>{t("settings.userNameHint")}</p>
            </div>
          </Card>

          <Card title={t("settings.preferences")}>
            <div className={styles.settingsList}>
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
                        backToQuestions: t("accent.builder.backToQuestions"),
                        confirm: t("accent.builder.confirm"),
                        cancel: t("common.cancel"),
                        close: t("common.close"),
                      },
                    }}
                  />
                </div>
              </div>
              <div className={styles.settingsRow}>
                <span className={styles.settingsLabel}>{t("app.language")}</span>
                <div className={styles.settingsControl}>
                  <Select
                    className={styles.settingsSelect}
                    aria-label={t("app.language")}
                    value={locale}
                    options={LOCALES.map((value) => ({
                      value,
                      label: LOCALE_NAMES[value],
                    }))}
                    onChange={(event) => setLocale(event.target.value)}
                  />
                </div>
              </div>
            </div>
          </Card>

          <Card title={t("install.title")}>
            {install.installed ? (
              <div className={styles.settingsList}>
                <div className={styles.settingsRow}>
                  <p className={styles.installState}>
                    <Check size={16} aria-hidden="true" />
                    {t("install.installed")}
                  </p>
                </div>
              </div>
            ) : (
              <div className={styles.settingsList}>
                <div className={`${styles.settingsRow} ${styles.settingsRowWideAction}`}>
                  <span className={styles.settingsDoc}>
                    <span className={styles.installHint}>{t("install.hint")}</span>
                    {!install.canPrompt && (
                      <span className={styles.settingsHint}>
                        {install.ios ? t("install.ios") : t("install.manual")}
                      </span>
                    )}
                  </span>
                  {install.canPrompt && (
                    <Button
                      variant="primary"
                      icon={<MonitorDown />}
                      onClick={() => void install.prompt()}
                    >
                      {t("install.action")}
                    </Button>
                  )}
                </div>
              </div>
            )}
          </Card>

          <Card title={t("settings.about")}>
            <div className={styles.settingsList}>
              <div className={styles.settingsRow}>
                <span className={styles.settingsLabel}>{t("settings.version")}</span>
                <span className={styles.version}>{appVersion}</span>
              </div>
              {buildTime && (
                <div className={styles.settingsRow}>
                  <span className={styles.settingsLabel}>{t("settings.built")}</span>
                  <span className={styles.version}>{buildTime}</span>
                </div>
              )}
              <div className={styles.settingsRow}>
                <span className={styles.settingsLabel}>{t("settings.updates")}</span>
                <span className={styles.installHint} role="status">
                  {formatUpdateStatus(appUpdate, appVersion, t)}
                </span>
                {appUpdate.updateReady && (
                  <Button
                    variant="primary"
                    onClick={appUpdate.update}
                    disabled={appUpdate.checking}
                  >
                    {t("settings.updateNow")}
                  </Button>
                )}
              </div>
            </div>
          </Card>

          <Card title={t("settings.documents")}>
            <div className={styles.settingsList}>
              <div className={styles.settingsRow}>
                <span className={styles.settingsDoc}>
                  <span className={styles.settingsLabel}>{t("settings.privacyTitle")}</span>
                </span>
                <Button variant="plain" onClick={() => onChangeSubpage("privacy")}>
                  {t("settings.viewPrivacy")}
                </Button>
              </div>
              <div className={styles.settingsRow}>
                <span className={styles.settingsDoc}>
                  <span className={styles.settingsLabel}>{t("settings.helpTitle")}</span>
                </span>
                <Button variant="plain" onClick={() => onChangeSubpage("help")}>
                  {t("settings.viewHelp")}
                </Button>
              </div>
              <div className={styles.settingsRow}>
                <span className={styles.settingsDoc}>
                  <span className={styles.settingsLabel}>{t("settings.openSourceTitle")}</span>
                </span>
                <Button variant="plain" onClick={() => onChangeSubpage("openSource")}>
                  {t("settings.viewOpenSource")}
                </Button>
              </div>
            </div>
          </Card>

          <Card title={t("settings.backup")}>
            <div className={styles.settingsList}>
              <div className={`${styles.settingsRow} ${styles.settingsRowWideAction}`}>
                <span className={styles.settingsDoc}>
                  <span className={styles.settingsHint}>{t("settings.backupHint")}</span>
                </span>
                <Button variant="primary" icon={<Download />} onClick={onExportBackup}>
                  {t("settings.exportBackup")}
                </Button>
              </div>
            </div>
          </Card>

          {(onSaveSnapshot || onRestoreHistory) && (
            <Card title={t("settings.history")}>
              <div className={styles.settingsList}>
                <div className={`${styles.settingsRow} ${styles.settingsRowWideAction}`}>
                  <span className={styles.settingsDoc}>
                    <span className={styles.settingsHint}>{t("settings.historyHint")}</span>
                  </span>
                  {onSaveSnapshot && (
                    <Button variant="secondary" icon={<History />} onClick={onSaveSnapshot}>
                      {t("settings.historySaveNow")}
                    </Button>
                  )}
                </div>
                {history.length === 0 ? (
                  <div className={styles.settingsRow}>
                    <span className={styles.settingsHint}>{t("settings.historyEmpty")}</span>
                  </div>
                ) : (
                  history.map((entry) => {
                    const timestamp = new Date(entry.createdAt).toLocaleString(intlLocale, {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    });
                    return (
                      <div key={entry.id} className={styles.settingsRow}>
                        <span className={styles.settingsDoc}>
                          <span className={styles.historyMeta}>
                            <span className={styles.historyTime}>{timestamp}</span>
                            <Badge>{t(`history.reason.${entry.reason}`)}</Badge>
                          </span>
                          <span className={styles.settingsHint}>
                            {t("settings.historyMeta", {
                              objectives: entry.objectiveCount,
                              journals: entry.journalCount,
                            })}
                          </span>
                        </span>
                        {onRestoreHistory && (
                          <Button
                            size="compact"
                            variant="secondary"
                            icon={<RotateCcw />}
                            onClick={() => onRestoreHistory(entry)}
                          >
                            {t("common.restore")}
                          </Button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </Card>
          )}
        </>
      ) : (
        <div className={styles.settingsSubpage}>
          {subpage === "privacy" && <DocumentPage kind="privacy" label={t("privacy.title")} />}
          {subpage === "help" && <DocumentPage kind="help" label={t("help.title")} />}
          {subpage === "openSource" && (
            <DocumentPage kind="openSource" label={t("openSource.title")} />
          )}
        </div>
      )}
    </div>
  );
}
