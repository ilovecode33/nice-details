import { useEffect, useState } from "react";
import { Badge, Button, NumberField } from "@ilovecode33/ui";
import {
  clamp,
  evaluatePace,
  formatValue,
  keyResultProgress,
  type KeyResult,
  type KeyResultCheckIn,
  type PaceStatus,
  type PeriodProgress,
} from "@ilovecode33/okr-shared";
import { useOkrI18n } from "../i18n";
import styles from "./KeyResultRow.module.css";

function paceTone(status: PaceStatus): "neutral" | "accent" | "success" | "danger" {
  if (status === "completed" || status === "ahead") return "success";
  if (status === "on_track") return "accent";
  if (status === "at_risk") return "danger";
  return "neutral";
}

function buildSparklinePoints(
  checkIns: readonly KeyResultCheckIn[],
  start: number,
  target: number,
): string {
  const span = target - start;
  const width = 46;
  const height = 14;
  return checkIns
    .map((point, index) => {
      const x = checkIns.length === 1 ? width : (index / (checkIns.length - 1)) * width + 1;
      const ratio =
        span === 0 ? (point.value >= target ? 1 : 0) : clamp((point.value - start) / span, 0, 1);
      const y = height + 1 - ratio * height;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

/**
 * One key result on the objective card: its progress, an optional description,
 * and the inline value controls. Saving only appears once the draft differs from
 * the stored value, so the row stays quiet until the user changes something.
 * Deleting a key result happens in the objective editor.
 */
export function KeyResultRow({
  kr,
  timing,
  onUpdate,
}: {
  kr: KeyResult;
  timing?: PeriodProgress;
  onUpdate: (value: number) => void;
}) {
  const { t, intlLocale } = useOkrI18n();
  const [draft, setDraft] = useState(() => String(kr.current));
  useEffect(() => setDraft(String(kr.current)), [kr.current]);

  const parsed = Number(draft);
  const valid = draft.trim() !== "" && Number.isFinite(parsed);
  const dirty = valid && parsed !== kr.current;
  const progress01 = keyResultProgress(kr);
  const percent = Math.round(progress01 * 100);
  const pace = timing ? evaluatePace(progress01, timing) : null;
  const checkIns = kr.checkIns ?? [];
  const step = kr.step ?? 5;
  const safeTarget = Number.isFinite(kr.target) ? kr.target : 0;
  const stageMax = Math.max(
    step,
    Math.ceil(Math.max(safeTarget, valid ? parsed : 0, 0) / step) * step,
  );

  function save() {
    if (!valid) return;
    onUpdate(parsed);
  }

  return (
    <li className={styles.kr}>
      <div className={styles.head}>
        <span className={styles.title}>{kr.title}</span>
        <span className={styles.numbers}>
          {t("kr.valueOf", {
            current: formatValue(kr.current, intlLocale),
            target: formatValue(kr.target, intlLocale),
          })}
        </span>
      </div>
      {kr.description && <p className={styles.description}>{kr.description}</p>}
      {(pace || checkIns.length > 0) && (
        <div className={styles.paceRow}>
          {pace && <Badge tone={paceTone(pace.status)}>{t(`pace.${pace.status}`)}</Badge>}
          {checkIns.length > 0 && (
            <span className={styles.trend}>
              {checkIns.length >= 2 && (
                <svg
                  className={styles.sparkline}
                  viewBox="0 0 48 16"
                  role="img"
                  aria-label={t("kr.trendAria", { title: kr.title })}
                >
                  <polyline
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={buildSparklinePoints(checkIns, kr.start, kr.target)}
                  />
                </svg>
              )}
              <span>
                {checkIns.length === 1
                  ? t("kr.checkInsOne")
                  : t("kr.checkIns", { count: checkIns.length })}
              </span>
            </span>
          )}
        </div>
      )}
      <div
        data-ui="progress-track"
        role="progressbar"
        aria-label={t("kr.progress", { title: kr.title })}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
      >
        <div style={{ width: `${percent}%` }} />
      </div>
      <div className={styles.update}>
        <NumberField
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          min={0}
          max={stageMax}
          step={step}
          aria-label={t("kr.valueLabel", { title: kr.title })}
          decreaseLabel={`${t("common.decrease")} ${t("kr.valueLabel", { title: kr.title })}`}
          increaseLabel={`${t("common.increase")} ${t("kr.valueLabel", { title: kr.title })}`}
        />
        {dirty && (
          <Button size="compact" onClick={save}>
            {t("common.save")}
          </Button>
        )}
      </div>
    </li>
  );
}
