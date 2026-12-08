import { useMemo, useState } from "react";
import { Badge, Button, Checkbox, Select, Sheet, TextArea } from "@ilovecode33/ui";
import {
  applyQuarterReview,
  buildQuarterReview,
  collectPeriods,
  type OKRState,
} from "@ilovecode33/okr-shared";
import { useOkrI18n } from "../i18n";
import styles from "./QuarterReviewSheet.module.css";

export interface QuarterReviewSheetProps {
  open?: boolean;
  state: OKRState;
  initialPeriod?: string;
  onApply: (nextState: OKRState) => void;
  onClose: () => void;
}

/** Modal sheet for scoring a quarter, recording a linked reflection journal, and rolling incomplete OKRs forward. */
export function QuarterReviewSheet({
  open = true,
  state,
  initialPeriod,
  onApply,
  onClose,
}: QuarterReviewSheetProps) {
  const { t } = useOkrI18n();
  const periods = useMemo(() => collectPeriods(state.objectives), [state.objectives]);
  const defaultPeriod =
    initialPeriod && periods.includes(initialPeriod) ? initialPeriod : (periods[0] ?? "");
  const [period, setPeriod] = useState(defaultPeriod);
  const summary = useMemo(
    () => buildQuarterReview(state.objectives, period),
    [state.objectives, period],
  );
  const incompleteItems = useMemo(
    () => summary.items.filter((item) => !item.completed),
    [summary.items],
  );
  const [rolloverIds, setRolloverIds] = useState<Set<string>>(
    () => new Set(incompleteItems.map((item) => item.objective.id)),
  );
  const [reflection, setReflection] = useState("");
  const [saveJournal, setSaveJournal] = useState(true);

  function handleChangePeriod(next: string) {
    setPeriod(next);
    const nextSummary = buildQuarterReview(state.objectives, next);
    setRolloverIds(
      new Set(nextSummary.items.filter((item) => !item.completed).map((item) => item.objective.id)),
    );
  }

  function toggleRollover(id: string, checked: boolean) {
    setRolloverIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function handleFinish() {
    const result = applyQuarterReview(state, {
      period,
      reflectionTitle: t("quarterReview.defaultTitle", { period }),
      reflectionBody: reflection,
      saveJournal,
      rolloverIds: [...rolloverIds],
    });
    onApply(result.nextState);
  }

  const canApply =
    summary.items.length > 0 &&
    (rolloverIds.size > 0 || (saveJournal && reflection.trim().length > 0));

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t("quarterReview.title")}
      closeLabel={t("common.close")}
    >
      <div className={styles.body}>
        {periods.length === 0 ? (
          <p className={styles.hint}>{t("quarterReview.empty")}</p>
        ) : (
          <>
            <div className={styles.field}>
              <span className={styles.fieldLabel}>{t("quarterReview.periodLabel")}</span>
              <Select
                aria-label={t("quarterReview.periodLabel")}
                value={period}
                options={periods.map((value) => ({ value, label: value }))}
                onChange={(event) => handleChangePeriod(event.target.value)}
              />
            </div>

            <p className={styles.summary}>
              {t("quarterReview.averageScore", {
                score: summary.averageScore.toFixed(1),
                completed: summary.completedCount,
                total: summary.items.length,
              })}
            </p>

            <ul className={styles.list}>
              {summary.items.map((item) => (
                <li key={item.objective.id} className={styles.item}>
                  <span className={styles.itemTitle}>{item.objective.title}</span>
                  <Badge tone={item.completed ? "success" : "accent"}>
                    {t("quarterReview.score", { score: item.score.toFixed(1) })} ·{" "}
                    {Math.round(item.progress * 100)}%
                  </Badge>
                </li>
              ))}
            </ul>

            <div className={styles.field}>
              <p className={styles.sectionHeading}>
                {t("quarterReview.rolloverHeading", { nextPeriod: summary.nextPeriod })}
              </p>
              {incompleteItems.length === 0 ? (
                <p className={styles.hint}>{t("quarterReview.rolloverEmpty")}</p>
              ) : (
                <ul className={styles.list}>
                  {incompleteItems.map((item) => (
                    <li key={item.objective.id} className={styles.item}>
                      <Checkbox
                        checked={rolloverIds.has(item.objective.id)}
                        onChange={(checked) => toggleRollover(item.objective.id, checked)}
                        label={item.objective.title}
                        deform={false}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <label className={styles.field}>
              <span className={styles.fieldLabel}>{t("quarterReview.reflectionLabel")}</span>
              <TextArea
                className={styles.textarea}
                rows={4}
                value={reflection}
                placeholder={t("quarterReview.reflectionPlaceholder")}
                onChange={(event) => setReflection(event.target.value)}
              />
            </label>

            <Checkbox
              checked={saveJournal}
              onChange={setSaveJournal}
              label={t("quarterReview.saveJournal")}
              deform={false}
            />
          </>
        )}

        <div className={styles.actions}>
          <Button variant="secondary" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button variant="primary" onClick={handleFinish} disabled={!canApply}>
            {t("quarterReview.apply")}
          </Button>
        </div>
      </div>
    </Sheet>
  );
}
