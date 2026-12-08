import { Suspense, lazy } from "react";
import { ActivityIndicator, Button, Card, EmptyState, Select } from "@ilovecode33/ui";
import {
  collectObjectiveBacklinks,
  type JournalEntry,
  type Objective,
  type ObjectiveSort,
} from "@ilovecode33/okr-shared";
import { CalendarCheck2, FileInput, Plus, RotateCcw, Target } from "lucide-react";
import { useOkrI18n } from "../i18n";
import { ALL_PERIODS } from "../useOkrStore";
import styles from "./OkrsView.module.css";

const ObjectiveCard = lazy(() =>
  import("./ObjectiveCard").then((module) => ({
    default: module.ObjectiveCard,
  })),
);

export interface OkrsViewProps {
  totalObjectives: number;
  visible: Objective[];
  periods: string[];
  period: string;
  sort: ObjectiveSort;
  onChangePeriod: (period: string) => void;
  onChangeSort: (sort: ObjectiveSort) => void;
  onNewObjective: () => void;
  onSmartImport?: () => void;
  onQuarterReview?: () => void;
  journals?: readonly JournalEntry[];
  onOpenJournal?: (entry: JournalEntry) => void;
  onEditObjective: (objective: Objective) => void;
  onDeleteObjective: (objective: Objective) => void;
  onUpdateKeyResult: (objectiveId: string, krId: string, current: number) => void;
  onResetSample?: () => void;
}

/** Displays period/sort filters and the interactive list of objectives. */
export function OkrsView({
  totalObjectives,
  visible,
  periods,
  period,
  sort,
  onChangePeriod,
  onChangeSort,
  onNewObjective,
  onSmartImport,
  onQuarterReview,
  journals = [],
  onOpenJournal,
  onEditObjective,
  onDeleteObjective,
  onUpdateKeyResult,
  onResetSample,
}: OkrsViewProps) {
  const { t } = useOkrI18n();

  const periodOptions = [
    { value: ALL_PERIODS, label: t("toolbar.allPeriods") },
    ...periods.map((value) => ({ value, label: value })),
  ];
  const sortOptions: Array<{ value: ObjectiveSort; label: string }> = [
    { value: "updated", label: t("sort.updated") },
    { value: "progress", label: t("sort.progress") },
    { value: "title", label: t("sort.title") },
  ];

  return (
    <>
      <section className={styles.toolbar} aria-label={t("toolbar.aria")}>
        <div className={styles.field}>
          <span className={styles.fieldLabel}>{t("toolbar.period")}</span>
          <Select
            aria-label={t("toolbar.filterAria")}
            value={period}
            options={periodOptions}
            onChange={(event) => onChangePeriod(event.target.value)}
          />
        </div>
        <div className={styles.field}>
          <span className={styles.fieldLabel}>{t("toolbar.sort")}</span>
          <Select<ObjectiveSort>
            aria-label={t("toolbar.sortAria")}
            value={sort}
            options={sortOptions}
            onChange={(event) => onChangeSort(event.target.value)}
          />
        </div>
        <Button variant="primary" onClick={onNewObjective} icon={<Plus />}>
          {t("toolbar.newObjective")}
        </Button>
        {onSmartImport && (
          <Button variant="secondary" onClick={onSmartImport} icon={<FileInput />}>
            {t("toolbar.smartImport")}
          </Button>
        )}
        {totalObjectives > 0 && onQuarterReview && (
          <Button variant="secondary" onClick={onQuarterReview} icon={<CalendarCheck2 />}>
            {t("toolbar.quarterReview")}
          </Button>
        )}
        {import.meta.env.DEV && onResetSample && (
          <Button variant="plain" onClick={onResetSample} icon={<RotateCcw />}>
            {t("toolbar.reset")}
          </Button>
        )}
      </section>

      {visible.length === 0 ? (
        <Card>
          <div className={styles.empty}>
            <EmptyState
              icon={<Target />}
              title={totalObjectives ? t("empty.noPeriod") : t("empty.noObjectives")}
              detail={t("empty.detail")}
            />
            <Button variant="primary" onClick={onNewObjective} icon={<Plus />}>
              {t("toolbar.newObjective")}
            </Button>
          </div>
        </Card>
      ) : (
        <Suspense fallback={<ActivityIndicator label={t("loading")} />}>
          <section className={styles.list} aria-label={t("list.aria")}>
            {visible.map((objective) => (
              <ObjectiveCard
                key={objective.id}
                objective={objective}
                linkedJournals={collectObjectiveBacklinks(objective, journals)}
                onOpenJournal={onOpenJournal}
                onEdit={() => onEditObjective(objective)}
                onDelete={() => onDeleteObjective(objective)}
                onUpdateKr={(krId, current) => onUpdateKeyResult(objective.id, krId, current)}
              />
            ))}
          </section>
        </Suspense>
      )}
    </>
  );
}
