import { useId } from "react";
import { Button, NumberField, TextArea, TextInput } from "@ilovecode33/ui";
import { ChevronDown, Trash2 } from "lucide-react";
import { useOkrI18n } from "../i18n";
import { summarizeKr, type DraftKR } from "./objectiveDraft";
import styles from "./KeyResultDraftRow.module.css";

export interface KeyResultDraftRowProps {
  kr: DraftKR;
  index: number;
  expanded: boolean;
  panelId: string;
  onToggle: (id: string) => void;
  onPatch: (id: string, patch: Partial<DraftKR>) => void;
  onRemove: (id: string) => void;
}

/** Collapsible editor card for a single draft key result inside ObjectiveEditor. */
export function KeyResultDraftRow({
  kr,
  index,
  expanded,
  panelId,
  onToggle,
  onPatch,
  onRemove,
}: KeyResultDraftRowProps) {
  const { t, intlLocale } = useOkrI18n();
  const fieldId = useId();
  const startId = `${fieldId}-start`;
  const targetId = `${fieldId}-target`;
  const currentId = `${fieldId}-current`;
  const titleText = kr.title.trim();
  const summary = summarizeKr(kr, intlLocale);

  return (
    <li className={expanded ? styles.kr : `${styles.kr} ${styles.krCollapsed}`}>
      <div className={expanded ? `${styles.krHeader} ${styles.krHeaderExpanded}` : styles.krHeader}>
        <button
          type="button"
          className={styles.krToggle}
          aria-expanded={expanded}
          aria-controls={panelId}
          aria-label={t(expanded ? "editor.collapseKeyResultAria" : "editor.expandKeyResultAria", {
            index: index + 1,
          })}
          onClick={() => onToggle(kr.id)}
        >
          <ChevronDown
            className={expanded ? `${styles.krChevron} ${styles.krChevronOpen}` : styles.krChevron}
            aria-hidden="true"
          />
          <span className={styles.krHeadingText}>
            <span className={styles.krHeaderTitle}>
              {t("editor.keyResult", { index: index + 1 })}
            </span>
            {!expanded && (
              <span
                className={
                  titleText
                    ? styles.krSummaryTitle
                    : `${styles.krSummaryTitle} ${styles.krSummaryUntitled}`
                }
              >
                {titleText || t("editor.untitledKeyResult")}
              </span>
            )}
          </span>
        </button>
        <Button
          size="compact"
          variant="plain"
          className={styles.removeBtn}
          icon={<Trash2 />}
          onClick={() => onRemove(kr.id)}
          aria-label={t("editor.removeKeyResultAria", { index: index + 1 })}
        >
          {t("common.remove")}
        </Button>
      </div>

      {expanded ? (
        <div id={panelId} className={styles.krGrid}>
          <div className={`${styles.field} ${styles.krTitleField}`}>
            <TextInput
              aria-label={t("editor.keyResult", { index: index + 1 })}
              className={styles.input}
              value={kr.title}
              onChange={(event) => onPatch(kr.id, { title: event.target.value })}
              placeholder={t("editor.keyResultPlaceholder")}
            />
          </div>
          <label className={`${styles.field} ${styles.krTitleField}`}>
            <span className={styles.fieldLabel}>{t("editor.description")}</span>
            <TextArea
              className={styles.input}
              rows={2}
              value={kr.description}
              onChange={(event) => onPatch(kr.id, { description: event.target.value })}
              placeholder={t("editor.descriptionPlaceholder")}
            />
          </label>
          <div className={styles.field}>
            <label className={styles.fieldLabel} htmlFor={startId}>
              {t("editor.start")}
            </label>
            <NumberField
              id={startId}
              className={styles.input}
              value={kr.start}
              decreaseLabel={t("common.decrease")}
              increaseLabel={t("common.increase")}
              onChange={(event) => onPatch(kr.id, { start: event.target.value })}
            />
          </div>
          <div className={styles.field}>
            <label className={styles.fieldLabel} htmlFor={targetId}>
              {t("editor.target")}
            </label>
            <NumberField
              id={targetId}
              className={styles.input}
              value={kr.target}
              decreaseLabel={t("common.decrease")}
              increaseLabel={t("common.increase")}
              onChange={(event) => onPatch(kr.id, { target: event.target.value })}
            />
          </div>
          <div className={styles.field}>
            <label className={styles.fieldLabel} htmlFor={currentId}>
              {t("editor.current")}
            </label>
            <NumberField
              id={currentId}
              className={styles.input}
              value={kr.current}
              decreaseLabel={t("common.decrease")}
              increaseLabel={t("common.increase")}
              onChange={(event) => onPatch(kr.id, { current: event.target.value })}
            />
          </div>
          <div className={styles.weightRow}>
            <span className={styles.fieldLabel}>{t("editor.weight")}</span>
            <NumberField
              className={styles.input}
              value={kr.weight}
              onValueChange={(weight) => onPatch(kr.id, { weight })}
              min={1}
              max={10}
              step={1}
              aria-label={t("editor.weightAria", { index: index + 1 })}
              decreaseLabel={`${t("common.decrease")} ${t("editor.weightAria", { index: index + 1 })}`}
              increaseLabel={`${t("common.increase")} ${t("editor.weightAria", { index: index + 1 })}`}
            />
          </div>
          <div className={styles.stepRow}>
            <span className={styles.fieldLabel}>{t("editor.step")}</span>
            <NumberField
              className={styles.input}
              value={kr.step}
              onValueChange={(step) => onPatch(kr.id, { step })}
              min={1}
              max={100}
              step={1}
              aria-label={t("editor.stepAria", { index: index + 1 })}
              decreaseLabel={`${t("common.decrease")} ${t("editor.stepAria", { index: index + 1 })}`}
              increaseLabel={`${t("common.increase")} ${t("editor.stepAria", { index: index + 1 })}`}
            />
          </div>
        </div>
      ) : (
        <div id={panelId} className={styles.krSummary}>
          <div className={styles.krProgressRow}>
            <div className={styles.krProgressTrack} data-ui="progress-track">
              <div style={{ width: `${summary.percent}%` }} />
            </div>
            <span className={styles.krProgressPercent}>{summary.percent}%</span>
          </div>
          <dl className={styles.krSummaryMetrics}>
            <div className={styles.krMetric}>
              <dt>{t("editor.start")}</dt>
              <dd>{summary.startText}</dd>
            </div>
            <div className={styles.krMetric}>
              <dt>{t("editor.current")}</dt>
              <dd>{summary.currentText}</dd>
            </div>
            <div className={styles.krMetric}>
              <dt>{t("editor.target")}</dt>
              <dd>{summary.targetText}</dd>
            </div>
            <div className={styles.krMetric}>
              <dt>{t("editor.weight")}</dt>
              <dd>{summary.weight}/10</dd>
            </div>
            <div className={styles.krMetric}>
              <dt>{t("editor.step")}</dt>
              <dd>{summary.step}</dd>
            </div>
          </dl>
        </div>
      )}
    </li>
  );
}
