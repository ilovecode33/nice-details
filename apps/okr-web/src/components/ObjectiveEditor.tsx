import { useId, useState } from "react";
import { Badge, Button, DatePicker, Select, Sheet, TextArea, TextInput } from "@ilovecode33/ui";
import { addMonths, formatQuarterSpan, quarterSpan, type Objective } from "@ilovecode33/okr-shared";
import { Calendar, Plus } from "lucide-react";
import { useOkrI18n } from "../i18n";
import { KeyResultDraftRow } from "./KeyResultDraftRow";
import {
  LENGTH_VALUES,
  blankKr,
  buildObjectiveFromDraft,
  matchedLength,
  toDraft,
  type Draft,
  type DraftKR,
} from "./objectiveDraft";
import styles from "./ObjectiveEditor.module.css";

export function ObjectiveEditor({
  open = true,
  objective,
  onSave,
  onClose,
}: {
  open?: boolean;
  objective: Objective | null;
  onSave: (objective: Objective) => void;
  onClose: () => void;
}) {
  const { t, intlLocale } = useOkrI18n();
  const baseId = useId();
  const startDateId = `${baseId}-start-date`;
  const endDateId = `${baseId}-end-date`;
  const calendarLabels = {
    previousMonth: t("calendar.previousMonth"),
    nextMonth: t("calendar.nextMonth"),
    today: t("calendar.today"),
    clear: t("calendar.clear"),
  };
  const [draft, setDraft] = useState<Draft>(() => toDraft(objective));
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => {
    if (!objective || objective.keyResults.length === 0) {
      return new Set(draft.keyResults.map((kr) => kr.id));
    }
    return new Set();
  });
  const [error, setError] = useState("");

  const lengthOptions: Array<{ value: string; label: string }> = [
    { value: "custom", label: t("editor.length.custom") },
    ...LENGTH_VALUES.map((months) => ({
      value: String(months),
      label: t(months === 1 ? "editor.length.month" : "editor.length.months", { count: months }),
    })),
  ];

  const quarterLabelText = formatQuarterSpan(quarterSpan(draft.startDate, draft.endDate));
  const quickLength = matchedLength(draft.startDate, draft.endDate);
  const quickLengthValue = quickLength ? String(quickLength) : "custom";

  function patchKr(id: string, patch: Partial<DraftKR>) {
    setDraft((prev) => ({
      ...prev,
      keyResults: prev.keyResults.map((kr) => (kr.id === id ? { ...kr, ...patch } : kr)),
    }));
  }

  function toggleKr(id: string) {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function addKr() {
    const nextKr = blankKr();
    setDraft((prev) => ({ ...prev, keyResults: [...prev.keyResults, nextKr] }));
    setExpandedIds((prev) => new Set(prev).add(nextKr.id));
  }

  function removeKr(id: string) {
    setDraft((prev) => ({
      ...prev,
      keyResults: prev.keyResults.filter((item) => item.id !== id),
    }));
    setExpandedIds((prev) => {
      if (!prev.has(id)) return prev;
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }

  function save() {
    const result = buildObjectiveFromDraft(draft);
    if (!result.ok) {
      setError(t(result.errorKey));
      return;
    }
    onSave(result.objective);
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={objective ? t("editor.title.edit") : t("editor.title.new")}
      closeLabel={t("common.close")}
    >
      <div className={styles.fields}>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>{t("editor.title")}</span>
          <TextInput
            className={styles.input}
            value={draft.title}
            onChange={(event) => {
              setDraft((prev) => ({ ...prev, title: event.target.value }));
              if (error) setError("");
            }}
            placeholder={t("editor.titlePlaceholder")}
          />
        </label>
        {error && (
          <p className={styles.error} data-ui="error" role="alert">
            {error}
          </p>
        )}
        <label className={styles.field}>
          <span className={styles.fieldLabel}>{t("editor.note")}</span>
          <TextArea
            className={`${styles.input} ${styles.textarea}`}
            value={draft.note}
            onChange={(event) => setDraft((prev) => ({ ...prev, note: event.target.value }))}
            placeholder={t("editor.notePlaceholder")}
            rows={3}
          />
        </label>

        <div className={styles.scheduleCard}>
          <div className={styles.datePair}>
            <div className={styles.field}>
              <label className={styles.fieldLabel} htmlFor={startDateId}>
                {t("editor.startDate")}
              </label>
              <DatePicker
                id={startDateId}
                className={styles.input}
                value={draft.startDate}
                clearable={false}
                locale={intlLocale}
                placeholder={t("calendar.selectDate")}
                dialogLabel={t("editor.startDate")}
                closeLabel={t("common.close")}
                labels={calendarLabels}
                onChange={(startDate) => {
                  setDraft((prev) => {
                    const keepLength = matchedLength(prev.startDate, prev.endDate);
                    return {
                      ...prev,
                      startDate,
                      endDate: keepLength ? addMonths(startDate, keepLength) : prev.endDate,
                    };
                  });
                  if (error) setError("");
                }}
              />
            </div>
            <div className={styles.field}>
              <label className={styles.fieldLabel} htmlFor={endDateId}>
                {t("editor.endDate")}
              </label>
              <DatePicker
                id={endDateId}
                className={styles.input}
                value={draft.endDate}
                min={draft.startDate || undefined}
                clearable={false}
                locale={intlLocale}
                placeholder={t("calendar.selectDate")}
                dialogLabel={t("editor.endDate")}
                closeLabel={t("common.close")}
                labels={calendarLabels}
                onChange={(endDate) => {
                  setDraft((prev) => ({ ...prev, endDate }));
                  if (error) setError("");
                }}
              />
            </div>
          </div>
          <div className={styles.field}>
            <span className={styles.fieldLabel}>{t("editor.quickLength")}</span>
            <Select
              aria-label={t("editor.quickLengthAria")}
              value={quickLengthValue}
              options={lengthOptions}
              onChange={(event) => {
                const value = event.target.value;
                if (value === "custom") return;
                const months = Number(value);
                if (!Number.isFinite(months)) return;
                setDraft((prev) => ({ ...prev, endDate: addMonths(prev.startDate, months) }));
                if (error) setError("");
              }}
            />
          </div>
          {quarterLabelText && (
            <p className={styles.periodHint}>
              <Calendar className={styles.periodIcon} aria-hidden="true" />
              <span>{t("editor.periodHint", { period: quarterLabelText })}</span>
            </p>
          )}
        </div>

        <div className={styles.krSection}>
          <div className={styles.sectionHeader}>
            <p className={styles.section}>{t("editor.keyResults")}</p>
            <Badge>{draft.keyResults.length}</Badge>
          </div>
          <ul className={styles.krList}>
            {draft.keyResults.map((kr, index) => (
              <KeyResultDraftRow
                key={kr.id}
                kr={kr}
                index={index}
                expanded={expandedIds.has(kr.id)}
                panelId={`${baseId}-${kr.id}-panel`}
                onToggle={toggleKr}
                onPatch={patchKr}
                onRemove={removeKr}
              />
            ))}
          </ul>
          <Button variant="secondary" icon={<Plus />} block onClick={addKr}>
            {t("editor.addKeyResult")}
          </Button>
        </div>

        <div className={styles.actions}>
          <Button variant="secondary" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button variant="primary" onClick={save}>
            {t("editor.saveObjective")}
          </Button>
        </div>
      </div>
    </Sheet>
  );
}
