import type { HistoryEntry } from "@ilovecode33/okr-shared";
import { useOkrI18n } from "../i18n";
import { DocumentPage } from "./DocumentPage";
import { SettingsHome, type SettingsHomeProps } from "./SettingsHome";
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
  install: SettingsHomeProps["install"];
  appUpdate: SettingsHomeProps["appUpdate"];
  onExportBackup: () => void;
  history?: readonly HistoryEntry[];
  onRestoreHistory?: (entry: HistoryEntry) => void;
}

/** Displays profile, appearance, install, update, legal documents, and backup settings. */
export function SettingsView(props: SettingsViewProps) {
  const { subpage, ...homeProps } = props;
  const { t } = useOkrI18n();

  return (
    <div className={styles.settings}>
      {subpage === "home" ? (
        <SettingsHome {...homeProps} />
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
