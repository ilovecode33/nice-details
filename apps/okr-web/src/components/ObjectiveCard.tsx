import { Badge, Button, Card, Divider, ProgressBar, Row } from "@ilovecode33/ui";
import {
  formatQuarterSpan,
  objectiveProgress,
  objectiveQuarters,
  periodProgress,
  type JournalEntry,
  type Objective,
} from "@ilovecode33/okr-shared";
import { NotebookPen, Pencil, Trash2 } from "lucide-react";
import { useOkrI18n } from "../i18n";
import { KeyResultRow } from "./KeyResultRow";
import styles from "./ObjectiveCard.module.css";

function formatDate(value: string, locale: string): string {
  return new Date(value).toLocaleDateString(locale);
}

export function ObjectiveCard({
  objective,
  linkedJournals = [],
  onOpenJournal,
  onEdit,
  onDelete,
  onUpdateKr,
}: {
  objective: Objective;
  linkedJournals?: readonly JournalEntry[];
  onOpenJournal?: (entry: JournalEntry) => void;
  onEdit: () => void;
  onDelete: () => void;
  onUpdateKr: (krId: string, current: number) => void;
}) {
  const { t, intlLocale } = useOkrI18n();
  const progress = Math.round(objectiveProgress(objective) * 100);
  const timing = periodProgress(objective.startDate, objective.endDate);
  const periodLabel = formatQuarterSpan(objectiveQuarters(objective)) || objective.period;
  const countdown =
    timing.status === "upcoming"
      ? t(timing.daysLeft === 1 ? "objective.startsInOne" : "objective.startsIn", {
          days: timing.daysLeft,
        })
      : timing.status === "ended"
        ? t("objective.periodEnded")
        : t(timing.daysLeft === 1 ? "objective.dayLeft" : "objective.daysLeft", {
            days: timing.daysLeft,
          });

  return (
    <Card title={objective.title}>
      <div className={styles.body}>
        <Row className={styles.meta}>
          <Badge tone="accent">{periodLabel}</Badge>
          <span className={styles.updated}>
            {t("objective.created", {
              date: formatDate(objective.createdAt, intlLocale),
            })}
          </span>
          <span className={styles.updated}>
            {t("objective.updated", {
              date: formatDate(objective.updatedAt, intlLocale),
            })}
          </span>
        </Row>
        {objective.note && <p className={styles.note}>{objective.note}</p>}
        <div className={styles.time}>
          <div className={styles.timeHeader}>
            <span>{countdown}</span>
            <span>{t("objective.elapsed", { percent: timing.percent })}</span>
          </div>
          <div
            data-ui="progress-track"
            role="progressbar"
            aria-label={t("objective.timeElapsed")}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={timing.percent}
          >
            <div style={{ width: `${timing.percent}%` }} />
          </div>
        </div>
        <ProgressBar value={progress} label={t("objective.progress", { title: objective.title })} />
        <Row className={styles.actions}>
          <Button
            size="compact"
            onClick={onEdit}
            icon={<Pencil />}
            aria-label={t("objective.editLabel", { title: objective.title })}
          >
            {t("common.edit")}
          </Button>
          <Button
            size="compact"
            variant="destructive"
            onClick={onDelete}
            icon={<Trash2 />}
            aria-label={t("objective.deleteLabel", { title: objective.title })}
          >
            {t("common.delete")}
          </Button>
        </Row>
        <Divider />
        {objective.keyResults.length ? (
          <ul className={styles.krList}>
            {objective.keyResults.map((kr) => (
              <KeyResultRow
                key={kr.id}
                kr={kr}
                timing={timing}
                onUpdate={(value) => onUpdateKr(kr.id, value)}
              />
            ))}
          </ul>
        ) : (
          <p className={styles.note}>{t("objective.noKeyResults")}</p>
        )}
        {linkedJournals.length > 0 && onOpenJournal && (
          <>
            <Divider />
            <div className={styles.backlinks}>
              <span className={styles.backlinksLabel}>{t("objective.backlinks")}</span>
              <div className={styles.backlinkList}>
                {linkedJournals.slice(0, 5).map((entry) => {
                  const title = entry.title.trim() || t("journal.untitled");
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      className={styles.backlinkChip}
                      aria-label={t("objective.openBacklinkAria", { title })}
                      onClick={() => onOpenJournal(entry)}
                    >
                      <NotebookPen size={14} aria-hidden="true" />
                      <span className={styles.backlinkDate}>{entry.date}</span>
                      <span className={styles.backlinkTitle}>{title}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </Card>
  );
}
