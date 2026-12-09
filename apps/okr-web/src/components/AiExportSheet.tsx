import { useMemo, useState } from "react";
import { Button, Select, Sheet } from "@ilovecode33/ui";
import {
  collectObjectiveBacklinks,
  selectActiveObjectives,
  type AiPromptMode,
  type JournalEntry,
  type Objective,
} from "@ilovecode33/okr-shared";
import { Copy } from "lucide-react";
import { useOkrI18n } from "../i18n";
import styles from "./AiExportSheet.module.css";

export type JournalWindowOption = "off" | "7" | "14" | "all";

export interface AiExportSelection {
  mode: AiPromptMode;
  journalDays?: number | "all";
}

export interface AiExportSheetProps {
  open?: boolean;
  objectives: readonly Objective[];
  journals: readonly JournalEntry[];
  onCopy: (selection: AiExportSelection) => void;
  onClose: () => void;
}

function toJournalDays(option: JournalWindowOption): number | "all" | undefined {
  if (option === "off") return undefined;
  if (option === "all") return "all";
  return Number(option);
}

/** Modal sheet allowing users to pick an AI coaching mode and linked journal context before copying. */
export function AiExportSheet({
  open = true,
  objectives,
  journals,
  onCopy,
  onClose,
}: AiExportSheetProps) {
  const { t } = useOkrI18n();
  const [mode, setMode] = useState<AiPromptMode>("weekly_review");
  const [journalWindow, setJournalWindow] = useState<JournalWindowOption>("14");

  const active = useMemo(() => selectActiveObjectives(objectives), [objectives]);
  const linkedCount = useMemo(() => {
    if (journalWindow === "off") return 0;
    const ids = new Set<string>();
    for (const item of active) {
      for (const entry of collectObjectiveBacklinks(item.objective, journals)) {
        ids.add(entry.id);
      }
    }
    return ids.size;
  }, [active, journals, journalWindow]);

  const modeOptions: Array<{ value: AiPromptMode; label: string }> = [
    { value: "weekly_review", label: t("aiExport.mode.weekly_review") },
    { value: "quarter_planning", label: t("aiExport.mode.quarter_planning") },
    { value: "risk_focus", label: t("aiExport.mode.risk_focus") },
  ];
  const journalOptions: Array<{ value: JournalWindowOption; label: string }> = [
    { value: "14", label: t("aiExport.journal.14") },
    { value: "7", label: t("aiExport.journal.7") },
    { value: "all", label: t("aiExport.journal.all") },
    { value: "off", label: t("aiExport.journal.off") },
  ];

  const cannotCopy = active.length === 0 && mode !== "quarter_planning";

  return (
    <Sheet open={open} onClose={onClose} title={t("aiExport.title")} closeLabel={t("common.close")}>
      <div className={styles.body}>
        <p className={styles.hint}>{t("aiExport.hint")}</p>

        <div className={styles.field}>
          <span className={styles.fieldLabel}>{t("aiExport.modeLabel")}</span>
          <Select<AiPromptMode>
            aria-label={t("aiExport.modeLabel")}
            value={mode}
            options={modeOptions}
            onChange={(event) => setMode(event.target.value)}
          />
        </div>

        <div className={styles.field}>
          <span className={styles.fieldLabel}>{t("aiExport.journalLabel")}</span>
          <Select<JournalWindowOption>
            aria-label={t("aiExport.journalLabel")}
            value={journalWindow}
            options={journalOptions}
            onChange={(event) => setJournalWindow(event.target.value)}
          />
        </div>

        <p className={styles.summary}>
          {t("aiExport.summary", { objectives: active.length, journals: linkedCount })}
        </p>

        {cannotCopy && <p className={styles.notice}>{t("aiExport.emptyNotice")}</p>}

        <div className={styles.actions}>
          <Button variant="secondary" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button
            variant="primary"
            icon={<Copy />}
            disabled={cannotCopy}
            onClick={() => onCopy({ mode, journalDays: toJournalDays(journalWindow) })}
          >
            {t("aiExport.copyAction")}
          </Button>
        </div>
      </div>
    </Sheet>
  );
}
