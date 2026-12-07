import { Badge } from "@ilovecode33/ui";
import {
  formatValue,
  type KeyResult,
  type KeyResultFieldChange,
  type KeyResultImportChange,
  type ObjectiveFieldChange,
  type ObjectiveImportChange,
  type SmartImportPlan,
} from "@ilovecode33/okr-shared";
import { AlertTriangle } from "lucide-react";
import { useOkrI18n } from "../i18n";
import styles from "./SmartImportPreview.module.css";

function renderKrSummary(kr: KeyResult, intlLocale: string): string {
  const start = formatValue(kr.start, intlLocale);
  const current = formatValue(kr.current, intlLocale);
  const target = formatValue(kr.target, intlLocale);
  return `${current} / ${target} (${start} → ${target}, ×${kr.weight})`;
}

function ObjectiveFieldDiff({ change }: { change: ObjectiveFieldChange }) {
  const { t } = useOkrI18n();
  if (change.field === "dates") {
    return (
      <li className={styles.diffRow}>
        <span className={styles.diffLabel}>{t("smartImport.field.dates")}:</span>
        <span className={styles.diffBefore}>
          {change.beforeStart} – {change.beforeEnd}
        </span>
        <span className={styles.diffArrow} aria-hidden="true">
          →
        </span>
        <span className={styles.diffAfter}>
          {change.afterStart} – {change.afterEnd}
        </span>
      </li>
    );
  }
  const label = t(change.field === "title" ? "smartImport.field.title" : "smartImport.field.note");
  return (
    <li className={styles.diffRow}>
      <span className={styles.diffLabel}>{label}:</span>
      <span className={styles.diffBefore}>{change.before || t("smartImport.emptyValue")}</span>
      <span className={styles.diffArrow} aria-hidden="true">
        →
      </span>
      <span className={styles.diffAfter}>{change.after || t("smartImport.emptyValue")}</span>
    </li>
  );
}

function KeyResultFieldDiff({
  change,
  intlLocale,
}: {
  change: KeyResultFieldChange;
  intlLocale: string;
}) {
  const { t } = useOkrI18n();
  const label = t(`smartImport.field.${change.field}`);
  const beforeText =
    typeof change.before === "number"
      ? formatValue(change.before, intlLocale)
      : change.before || t("smartImport.emptyValue");
  const afterText =
    typeof change.after === "number"
      ? formatValue(change.after, intlLocale)
      : change.after || t("smartImport.emptyValue");

  return (
    <li className={styles.diffRow}>
      <span className={styles.diffLabel}>{label}:</span>
      <span className={styles.diffBefore}>{beforeText}</span>
      <span className={styles.diffArrow} aria-hidden="true">
        →
      </span>
      <span className={styles.diffAfter}>{afterText}</span>
    </li>
  );
}

function KeyResultChangeItem({
  change,
  intlLocale,
}: {
  change: KeyResultImportChange;
  intlLocale: string;
}) {
  const { t } = useOkrI18n();
  if (change.kind === "add") {
    return (
      <li className={styles.krItem}>
        <div className={styles.krHeader}>
          <Badge tone="success">{t("smartImport.kr.add")}</Badge>
          <span className={styles.krTitle}>{change.keyResult.title}</span>
        </div>
        <span className={styles.krMeta}>{renderKrSummary(change.keyResult, intlLocale)}</span>
        {change.keyResult.description && (
          <span className={styles.krMeta}>{change.keyResult.description}</span>
        )}
      </li>
    );
  }
  if (change.kind === "delete") {
    return (
      <li className={styles.krItem}>
        <div className={styles.krHeader}>
          <Badge tone="danger">{t("smartImport.kr.delete")}</Badge>
          <span className={`${styles.krTitle} ${styles.krTitleDeleted}`}>
            {change.keyResult.title}
          </span>
        </div>
        <span className={styles.krMeta}>{renderKrSummary(change.keyResult, intlLocale)}</span>
      </li>
    );
  }
  return (
    <li className={styles.krItem}>
      <div className={styles.krHeader}>
        <Badge tone="accent">{t("smartImport.kr.update")}</Badge>
        <span className={styles.krTitle}>{change.after.title}</span>
      </div>
      <ul className={styles.diffList}>
        {change.fields.map((field) => (
          <KeyResultFieldDiff key={field.field} change={field} intlLocale={intlLocale} />
        ))}
      </ul>
    </li>
  );
}

function ObjectiveChangeCard({
  change,
  intlLocale,
}: {
  change: ObjectiveImportChange;
  intlLocale: string;
}) {
  const { t } = useOkrI18n();

  if (change.kind === "create") {
    const { objective } = change;
    return (
      <li className={`${styles.changeCard} ${styles.changeCardCreate}`}>
        <div className={styles.cardHeader}>
          <Badge tone="success">{t("smartImport.badge.create")}</Badge>
          <p className={styles.cardTitle}>{objective.title}</p>
        </div>
        <p className={styles.meta}>
          {objective.period} · {objective.startDate} – {objective.endDate}
        </p>
        {objective.note && <p className={styles.meta}>{objective.note}</p>}
        {objective.keyResults.length > 0 && (
          <ul className={styles.krList}>
            {objective.keyResults.map((kr) => (
              <KeyResultChangeItem
                key={kr.id}
                change={{ kind: "add", keyResult: kr }}
                intlLocale={intlLocale}
              />
            ))}
          </ul>
        )}
      </li>
    );
  }

  if (change.kind === "delete") {
    const { objective } = change;
    const krCount = objective.keyResults.length;
    return (
      <li className={`${styles.changeCard} ${styles.changeCardDelete}`}>
        <div className={styles.cardHeader}>
          <Badge tone="danger">{t("smartImport.badge.delete")}</Badge>
          <p className={`${styles.cardTitle} ${styles.cardTitleDeleted}`}>{objective.title}</p>
        </div>
        <p className={styles.meta}>
          {objective.period} · {objective.startDate} – {objective.endDate}
          {krCount > 0 &&
            ` · ${
              krCount === 1
                ? t("smartImport.krCountOne")
                : t("smartImport.krCount", { count: krCount })
            }`}
        </p>
      </li>
    );
  }

  return (
    <li className={`${styles.changeCard} ${styles.changeCardUpdate}`}>
      <div className={styles.cardHeader}>
        <Badge tone="accent">{t("smartImport.badge.update")}</Badge>
        <p className={styles.cardTitle}>{change.after.title}</p>
      </div>
      {change.fields.length > 0 && (
        <ul className={styles.diffList}>
          {change.fields.map((field) => (
            <ObjectiveFieldDiff key={field.field} change={field} />
          ))}
        </ul>
      )}
      {change.keyResults.length > 0 && (
        <ul className={styles.krList}>
          {change.keyResults.map((krChange) => (
            <KeyResultChangeItem
              key={
                krChange.kind === "update"
                  ? `${krChange.kind}-${krChange.after.id}`
                  : `${krChange.kind}-${krChange.keyResult.id}`
              }
              change={krChange}
              intlLocale={intlLocale}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

/** Structured change preview rendered before the user confirms a smart import. */
export function SmartImportPreview({ plan }: { plan: SmartImportPlan }) {
  const { t, intlLocale } = useOkrI18n();
  const { summary } = plan;
  const hasDeletions = summary.deletedObjectives > 0 || summary.deletedKeyResults > 0;

  return (
    <section className={styles.preview} aria-label={t("smartImport.previewHeading")}>
      <div className={styles.header}>
        <div className={styles.headingRow}>
          <h3 className={styles.heading}>{t("smartImport.previewHeading")}</h3>
          <div className={styles.summaryBadges}>
            {summary.createdObjectives > 0 && (
              <Badge tone="success">
                {t("smartImport.summary.created", { count: summary.createdObjectives })}
              </Badge>
            )}
            {summary.updatedObjectives > 0 && (
              <Badge tone="accent">
                {t("smartImport.summary.updated", { count: summary.updatedObjectives })}
              </Badge>
            )}
            {summary.deletedObjectives > 0 && (
              <Badge tone="danger">
                {t("smartImport.summary.deleted", { count: summary.deletedObjectives })}
              </Badge>
            )}
          </div>
        </div>
        <p className={styles.hint}>{t("smartImport.previewHint")}</p>
      </div>

      {hasDeletions && (
        <p className={styles.deleteWarning} role="note">
          <AlertTriangle className={styles.warningIcon} aria-hidden="true" />
          <span>{t("smartImport.deleteWarning")}</span>
        </p>
      )}

      <ul className={styles.changeList}>
        {plan.changes.map((change) => (
          <ObjectiveChangeCard
            key={
              change.kind === "update"
                ? `${change.kind}-${change.after.id}`
                : `${change.kind}-${change.objective.id}`
            }
            change={change}
            intlLocale={intlLocale}
          />
        ))}
      </ul>
    </section>
  );
}
