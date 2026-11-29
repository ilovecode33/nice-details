import { useId, useState } from 'react';
import {
  Badge,
  Button,
  NumberField,
  Select,
  Sheet,
  Stepper,
  TextArea,
  TextInput,
} from '@ilovecode33/ui';
import {
  addMonths,
  clamp,
  formatQuarterSpan,
  formatValue,
  keyResultProgress,
  newId,
  quarterLabel,
  quarterSpan,
  todayIso,
  type KeyResult,
  type Objective,
} from '@ilovecode33/okr-shared';
import { Calendar, ChevronDown, Plus, Trash2 } from 'lucide-react';
import { useOkrI18n } from '../i18n';
import styles from './ObjectiveEditor.module.css';

const LENGTH_VALUES = [1, 2, 3, 6, 12] as const;
const DEFAULT_STEP = 5;

interface DraftKR {
  id: string;
  title: string;
  description: string;
  start: string;
  target: string;
  current: string;
  weight: number;
  step: number;
}

interface Draft {
  id: string;
  title: string;
  note: string;
  startDate: string;
  endDate: string;
  createdAt: string;
  keyResults: DraftKR[];
}

function blankKr(): DraftKR {
  return {
    id: newId(),
    title: '',
    description: '',
    start: '0',
    target: '100',
    current: '0',
    weight: 5,
    step: DEFAULT_STEP,
  };
}

function toDraft(objective: Objective | null): Draft {
  if (!objective) {
    const startDate = todayIso();
    return {
      id: newId(),
      title: '',
      note: '',
      startDate,
      endDate: addMonths(startDate, 2),
      createdAt: new Date().toISOString(),
      keyResults: [blankKr()],
    };
  }
  return {
    id: objective.id,
    title: objective.title,
    note: objective.note,
    startDate: objective.startDate,
    endDate: objective.endDate,
    createdAt: objective.createdAt,
    keyResults: objective.keyResults.length
      ? objective.keyResults.map((kr) => ({
          id: kr.id,
          title: kr.title,
          description: kr.description ?? '',
          start: String(kr.start),
          target: String(kr.target),
          current: String(kr.current),
          weight: kr.weight,
          step: kr.step ?? DEFAULT_STEP,
        }))
      : [blankKr()],
  };
}

function numeric(value: string, fallback: number): number {
  const parsed = Number(value);
  return value.trim() !== '' && Number.isFinite(parsed) ? parsed : fallback;
}

/** Returns the quick-length option matching the current dates, if any. */
function matchedLength(startDate: string, endDate: string): number | undefined {
  if (!startDate || !endDate) return undefined;
  return LENGTH_VALUES.find((months) => addMonths(startDate, months) === endDate);
}

/** Builds normalized values and formatted strings for a collapsed key result summary. */
function summarizeKr(kr: DraftKR, intlLocale: string) {
  const start = numeric(kr.start, 0);
  const target = numeric(kr.target, 0);
  const current = numeric(kr.current, 0);
  const weight = clamp(Math.round(numeric(String(kr.weight), 5)), 1, 10);
  const percent = Math.round(
    keyResultProgress({
      id: kr.id,
      title: kr.title,
      start,
      target,
      current,
      weight,
    }) * 100,
  );
  return {
    startText: formatValue(start, intlLocale),
    currentText: formatValue(current, intlLocale),
    targetText: formatValue(target, intlLocale),
    weight,
    step: kr.step,
    percent,
  };
}

export function ObjectiveEditor({
  objective,
  onSave,
  onClose,
}: {
  objective: Objective | null;
  onSave: (objective: Objective) => void;
  onClose: () => void;
}) {
  const { t, intlLocale } = useOkrI18n();
  const baseId = useId();
  const [draft, setDraft] = useState<Draft>(() => toDraft(objective));
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => {
    // Expand the starter blank KR for new/empty objectives; collapse existing KRs to show summaries.
    if (!objective || objective.keyResults.length === 0) {
      return new Set(draft.keyResults.map((kr) => kr.id));
    }
    return new Set();
  });
  const [error, setError] = useState('');

  const lengthOptions: Array<{ value: string; label: string }> = [
    { value: 'custom', label: t('editor.length.custom') },
    ...LENGTH_VALUES.map((months) => ({
      value: String(months),
      label: t(
        months === 1 ? 'editor.length.month' : 'editor.length.months',
        { count: months },
      ),
    })),
  ];

  const quarterLabelText = formatQuarterSpan(
    quarterSpan(draft.startDate, draft.endDate),
  );
  const quickLength = matchedLength(draft.startDate, draft.endDate);
  const quickLengthValue = quickLength ? String(quickLength) : 'custom';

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
    const title = draft.title.trim();
    if (!title) {
      setError(t('editor.error.title'));
      return;
    }
    if (!draft.startDate || !draft.endDate) {
      setError(t('editor.error.dates'));
      return;
    }
    if (draft.endDate < draft.startDate) {
      setError(t('editor.error.order'));
      return;
    }
    const keyResults: KeyResult[] = draft.keyResults
      .filter((kr) => kr.title.trim() !== '')
      .map((kr) => {
        const description = kr.description.trim();
        return {
          id: kr.id,
          title: kr.title.trim(),
          ...(description ? { description } : {}),
          start: numeric(kr.start, 0),
          target: numeric(kr.target, 0),
          current: numeric(kr.current, 0),
          weight: clamp(Math.round(numeric(String(kr.weight), 5)), 1, 10),
          step: clamp(Math.round(numeric(String(kr.step), DEFAULT_STEP)), 1, 100),
        };
      });
    onSave({
      id: draft.id,
      title,
      note: draft.note.trim(),
      period: quarterLabel(draft.startDate),
      startDate: draft.startDate,
      endDate: draft.endDate,
      keyResults,
      createdAt: draft.createdAt,
      updatedAt: new Date().toISOString(),
    });
  }

  return (
    <Sheet
      open
      onClose={onClose}
      title={
        objective ? t('editor.title.edit') : t('editor.title.new')
      }
      closeLabel={t('common.close')}
    >
      <div className={styles.fields}>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>{t('editor.title')}</span>
          <TextInput
            className={styles.input}
            value={draft.title}
            onChange={(event) => {
              setDraft((prev) => ({ ...prev, title: event.target.value }));
              if (error) setError('');
            }}
            placeholder={t('editor.titlePlaceholder')}
          />
        </label>
        {error && (
          <p className={styles.error} data-ui="error" role="alert">
            {error}
          </p>
        )}
        <label className={styles.field}>
          <span className={styles.fieldLabel}>{t('editor.note')}</span>
          <TextArea
            className={`${styles.input} ${styles.textarea}`}
            value={draft.note}
            onChange={(event) => setDraft((prev) => ({ ...prev, note: event.target.value }))}
            placeholder={t('editor.notePlaceholder')}
            rows={3}
          />
        </label>

        <div className={styles.scheduleCard}>
          <div className={styles.datePair}>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>{t('editor.startDate')}</span>
              <TextInput
                className={`${styles.input} ${styles.dateInput}`}
                type="date"
                value={draft.startDate}
                onChange={(event) => {
                  const startDate = event.target.value;
                  setDraft((prev) => {
                    const keepLength = matchedLength(prev.startDate, prev.endDate);
                    return {
                      ...prev,
                      startDate,
                      endDate: keepLength ? addMonths(startDate, keepLength) : prev.endDate,
                    };
                  });
                  if (error) setError('');
                }}
              />
            </label>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>{t('editor.endDate')}</span>
              <TextInput
                className={`${styles.input} ${styles.dateInput}`}
                type="date"
                value={draft.endDate}
                onChange={(event) => {
                  setDraft((prev) => ({ ...prev, endDate: event.target.value }));
                  if (error) setError('');
                }}
              />
            </label>
          </div>
          <div className={styles.field}>
            <span className={styles.fieldLabel}>{t('editor.quickLength')}</span>
            <Select
              aria-label={t('editor.quickLengthAria')}
              value={quickLengthValue}
              options={lengthOptions}
              onChange={(event) => {
                const value = event.target.value;
                if (value === 'custom') return;
                const months = Number(value);
                if (!Number.isFinite(months)) return;
                setDraft((prev) => ({
                  ...prev,
                  endDate: addMonths(prev.startDate, months),
                }));
                if (error) setError('');
              }}
            />
          </div>
          {quarterLabelText && (
            <p className={styles.periodHint}>
              <Calendar className={styles.periodIcon} aria-hidden="true" />
              <span>{t('editor.periodHint', { period: quarterLabelText })}</span>
            </p>
          )}
        </div>

        <div className={styles.krSection}>
          <div className={styles.sectionHeader}>
            <p className={styles.section}>{t('editor.keyResults')}</p>
            <Badge>{draft.keyResults.length}</Badge>
          </div>
          <ul className={styles.krList}>
            {draft.keyResults.map((kr, index) => {
              const isExpanded = expandedIds.has(kr.id);
              const panelId = `${baseId}-${kr.id}-panel`;
              const titleText = kr.title.trim();
              const summary = summarizeKr(kr, intlLocale);

              return (
                <li
                  className={
                    isExpanded ? styles.kr : `${styles.kr} ${styles.krCollapsed}`
                  }
                  key={kr.id}
                >
                  <div
                    className={
                      isExpanded
                        ? `${styles.krHeader} ${styles.krHeaderExpanded}`
                        : styles.krHeader
                    }
                  >
                    <button
                      type="button"
                      className={styles.krToggle}
                      aria-expanded={isExpanded}
                      aria-controls={panelId}
                      aria-label={t(
                        isExpanded
                          ? 'editor.collapseKeyResultAria'
                          : 'editor.expandKeyResultAria',
                        { index: index + 1 },
                      )}
                      onClick={() => toggleKr(kr.id)}
                    >
                      <ChevronDown
                        className={
                          isExpanded
                            ? `${styles.krChevron} ${styles.krChevronOpen}`
                            : styles.krChevron
                        }
                        aria-hidden="true"
                      />
                      <span className={styles.krHeadingText}>
                        <span className={styles.krHeaderTitle}>
                          {t('editor.keyResult', { index: index + 1 })}
                        </span>
                        {!isExpanded && (
                          <span
                            className={
                              titleText
                                ? styles.krSummaryTitle
                                : `${styles.krSummaryTitle} ${styles.krSummaryUntitled}`
                            }
                          >
                            {titleText || t('editor.untitledKeyResult')}
                          </span>
                        )}
                      </span>
                    </button>
                    <Button
                      size="compact"
                      variant="plain"
                      className={styles.removeBtn}
                      icon={<Trash2 />}
                      onClick={() => removeKr(kr.id)}
                      aria-label={t('editor.removeKeyResultAria', {
                        index: index + 1,
                      })}
                    >
                      {t('common.remove')}
                    </Button>
                  </div>

                  {isExpanded ? (
                    <div id={panelId} className={styles.krGrid}>
                      <div className={`${styles.field} ${styles.krTitleField}`}>
                        <TextInput
                          aria-label={t('editor.keyResult', { index: index + 1 })}
                          className={styles.input}
                          value={kr.title}
                          onChange={(event) => patchKr(kr.id, { title: event.target.value })}
                          placeholder={t('editor.keyResultPlaceholder')}
                        />
                      </div>
                      <label className={`${styles.field} ${styles.krTitleField}`}>
                        <span className={styles.fieldLabel}>
                          {t('editor.description')}
                        </span>
                        <TextArea
                          className={styles.input}
                          rows={2}
                          value={kr.description}
                          onChange={(event) =>
                            patchKr(kr.id, { description: event.target.value })
                          }
                          placeholder={t('editor.descriptionPlaceholder')}
                        />
                      </label>
                      <label className={styles.field}>
                        <span className={styles.fieldLabel}>{t('editor.start')}</span>
                        <NumberField
                          className={styles.input}
                          value={kr.start}
                          onChange={(event) => patchKr(kr.id, { start: event.target.value })}
                        />
                      </label>
                      <label className={styles.field}>
                        <span className={styles.fieldLabel}>{t('editor.target')}</span>
                        <NumberField
                          className={styles.input}
                          value={kr.target}
                          onChange={(event) => patchKr(kr.id, { target: event.target.value })}
                        />
                      </label>
                      <label className={styles.field}>
                        <span className={styles.fieldLabel}>{t('editor.current')}</span>
                        <NumberField
                          className={styles.input}
                          value={kr.current}
                          onChange={(event) => patchKr(kr.id, { current: event.target.value })}
                        />
                      </label>
                      <div className={styles.weightRow}>
                        <span className={styles.fieldLabel}>{t('editor.weight')}</span>
                        <Stepper
                          value={kr.weight}
                          onChange={(weight) => patchKr(kr.id, { weight })}
                          min={1}
                          max={10}
                          step={1}
                          label={t('editor.weightAria', { index: index + 1 })}
                          decreaseLabel={t('common.decrease')}
                          increaseLabel={t('common.increase')}
                        />
                      </div>
                      <div className={styles.stepRow}>
                        <span className={styles.fieldLabel}>{t('editor.step')}</span>
                        <Stepper
                          value={kr.step}
                          onChange={(step) => patchKr(kr.id, { step })}
                          min={1}
                          max={100}
                          step={1}
                          label={t('editor.stepAria', { index: index + 1 })}
                          decreaseLabel={t('common.decrease')}
                          increaseLabel={t('common.increase')}
                        />
                      </div>
                    </div>
                  ) : (
                    <div id={panelId} className={styles.krSummary}>
                      <div className={styles.krProgressRow}>
                        <div className={styles.krProgressTrack} data-ui="progress-track">
                          <div style={{ width: `${summary.percent}%` }} />
                        </div>
                        <span className={styles.krProgressPercent}>
                          {summary.percent}%
                        </span>
                      </div>
                      <dl className={styles.krSummaryMetrics}>
                        <div className={styles.krMetric}>
                          <dt>{t('editor.start')}</dt>
                          <dd>{summary.startText}</dd>
                        </div>
                        <div className={styles.krMetric}>
                          <dt>{t('editor.current')}</dt>
                          <dd>{summary.currentText}</dd>
                        </div>
                        <div className={styles.krMetric}>
                          <dt>{t('editor.target')}</dt>
                          <dd>{summary.targetText}</dd>
                        </div>
                        <div className={styles.krMetric}>
                          <dt>{t('editor.weight')}</dt>
                          <dd>{summary.weight}/10</dd>
                        </div>
                        <div className={styles.krMetric}>
                          <dt>{t('editor.step')}</dt>
                          <dd>{summary.step}</dd>
                        </div>
                      </dl>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          <Button
            variant="secondary"
            icon={<Plus />}
            block
            onClick={addKr}
          >
            {t('editor.addKeyResult')}
          </Button>
        </div>

        <div className={styles.actions}>
          <Button variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button variant="primary" onClick={save}>
            {t('editor.saveObjective')}
          </Button>
        </div>
      </div>
    </Sheet>
  );
}
