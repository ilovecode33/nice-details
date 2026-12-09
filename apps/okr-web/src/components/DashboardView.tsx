import { Badge, Button, Card, EmptyState, ProgressBar, Stat } from "@ilovecode33/ui";
import {
  evaluatePace,
  objectiveProgress,
  type Objective,
  type PaceStatus,
} from "@ilovecode33/okr-shared";
import { FileInput, Pencil, Sparkles, Target } from "lucide-react";
import { useOkrI18n } from "../i18n";
import type { FocusObjective } from "../useOkrStore";
import styles from "./DashboardView.module.css";

function paceTone(status: PaceStatus): "neutral" | "accent" | "success" | "danger" {
  if (status === "completed" || status === "ahead") return "success";
  if (status === "on_track") return "accent";
  if (status === "at_risk") return "danger";
  return "neutral";
}

export interface DashboardViewProps {
  objectiveCount: number;
  progress: number;
  completedKrs: number;
  focus: FocusObjective[];
  onViewAllOkrs: () => void;
  onEditObjective: (objective: Objective) => void;
  onCopyActiveOkrs?: () => void;
  onSmartImport?: () => void;
}

/** Shows high-level OKR summary stats and active focus objectives. */
export function DashboardView({
  objectiveCount,
  progress,
  completedKrs,
  focus,
  onViewAllOkrs,
  onEditObjective,
  onCopyActiveOkrs,
  onSmartImport,
}: DashboardViewProps) {
  const { t } = useOkrI18n();

  return (
    <>
      <section className={styles.summary} aria-label={t("summary.aria")}>
        <Stat label={t("summary.objectives")} value={objectiveCount} tone="accent" />
        <div className={styles.summaryProgress}>
          <span className={styles.summaryValue}>{progress}%</span>
          <span className={styles.summaryLabel}>{t("summary.overallProgress")}</span>
          <ProgressBar value={progress} label={t("summary.overallProgress")} />
        </div>
        <Stat label={t("summary.completedKeyResults")} value={completedKrs} tone="success" />
      </section>

      <section className={styles.focus} aria-label={t("dashboard.focus")}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>{t("dashboard.focus")}</h2>
          <div className={styles.sectionActions}>
            {onCopyActiveOkrs && (
              <Button
                size="compact"
                variant="secondary"
                icon={<Sparkles />}
                aria-label={t("dashboard.copyForAiAria")}
                onClick={onCopyActiveOkrs}
              >
                {t("dashboard.copyForAi")}
              </Button>
            )}
            {onSmartImport && (
              <Button
                size="compact"
                variant="secondary"
                icon={<FileInput />}
                aria-label={t("dashboard.smartImportAria")}
                onClick={onSmartImport}
              >
                {t("dashboard.smartImport")}
              </Button>
            )}
            <Button variant="plain" onClick={onViewAllOkrs}>
              {t("dashboard.viewAll")}
            </Button>
          </div>
        </div>
        {focus.length === 0 ? (
          <Card>
            <div className={styles.empty}>
              <EmptyState
                icon={<Target />}
                title={t("dashboard.empty")}
                detail={t("empty.detail")}
              />
            </div>
          </Card>
        ) : (
          <div className={styles.focusList}>
            {focus.map(({ objective, timing }) => {
              const progress01 = objectiveProgress(objective);
              const value = Math.round(progress01 * 100);
              const pace = evaluatePace(progress01, timing);
              return (
                <Card key={objective.id}>
                  <div className={styles.focusCard}>
                    <div className={styles.focusTitleRow}>
                      <span className={styles.focusTitle}>{objective.title}</span>
                      <Badge tone={paceTone(pace.status)}>{t(`pace.${pace.status}`)}</Badge>
                      <Button
                        size="compact"
                        variant="plain"
                        icon={<Pencil />}
                        aria-label={t("objective.editLabel", {
                          title: objective.title,
                        })}
                        onClick={() => onEditObjective(objective)}
                      >
                        {t("common.edit")}
                      </Button>
                    </div>
                    <ProgressBar
                      value={value}
                      label={t("objective.progress", {
                        title: objective.title,
                      })}
                    />
                    <span className={styles.focusMeta}>
                      {timing.daysLeft === 1
                        ? t("objective.dayLeft", { days: 1 })
                        : t("objective.daysLeft", {
                            days: timing.daysLeft,
                          })}
                    </span>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
