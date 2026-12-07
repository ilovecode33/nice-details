import { useState } from "react";
import { Button, Sheet, TextArea } from "@ilovecode33/ui";
import {
  planSmartImport,
  type OKRState,
  type SmartImportIssue,
  type SmartImportPlan,
} from "@ilovecode33/okr-shared";
import { useOkrI18n } from "../i18n";
import { formatSmartImportIssue } from "./smartImportFormat";
import { SmartImportPreview } from "./SmartImportPreview";
import styles from "./SmartImportSheet.module.css";

export interface SmartImportSheetProps {
  open?: boolean;
  state: OKRState;
  onConfirm: (nextState: OKRState) => void;
  onClose: () => void;
}

/** Two-step sheet to paste AI JSON, preview upcoming OKR changes, and confirm applying them. */
export function SmartImportSheet({
  open = true,
  state,
  onConfirm,
  onClose,
}: SmartImportSheetProps) {
  const { t } = useOkrI18n();
  const [rawText, setRawText] = useState("");
  const [issues, setIssues] = useState<SmartImportIssue[]>([]);
  const [plan, setPlan] = useState<SmartImportPlan | null>(null);

  function handlePreview() {
    const result = planSmartImport(state, rawText);
    if (!result.ok) {
      setIssues(result.issues);
      setPlan(null);
      return;
    }
    setIssues([]);
    setPlan(result.plan);
  }

  function handleConfirm() {
    if (!plan) return;
    onConfirm(plan.nextState);
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t("smartImport.title")}
      closeLabel={t("common.close")}
    >
      <div className={styles.body}>
        {plan ? (
          <>
            <SmartImportPreview plan={plan} />
            <div className={styles.actions}>
              <Button variant="secondary" onClick={() => setPlan(null)}>
                {t("smartImport.backToEdit")}
              </Button>
              <Button variant="primary" onClick={handleConfirm}>
                {t("smartImport.confirmAction")}
              </Button>
            </div>
          </>
        ) : (
          <>
            <p className={styles.hint}>{t("smartImport.hint")}</p>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>{t("smartImport.inputLabel")}</span>
              <TextArea
                className={styles.textarea}
                value={rawText}
                placeholder={t("smartImport.inputPlaceholder")}
                rows={10}
                onChange={(event) => {
                  setRawText(event.target.value);
                  if (issues.length > 0) setIssues([]);
                }}
              />
            </label>

            {issues.length > 0 && (
              <div className={styles.errorBox} role="alert">
                {issues.length === 1 ? (
                  <span>{formatSmartImportIssue(issues[0], t)}</span>
                ) : (
                  <ul className={styles.errorList}>
                    {issues.map((issue, idx) => (
                      <li
                        key={`${issue.code}-${issue.operationIndex ?? 0}-${issue.keyResultIndex ?? 0}-${idx}`}
                      >
                        {formatSmartImportIssue(issue, t)}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <div className={styles.actions}>
              <Button variant="secondary" onClick={onClose}>
                {t("common.cancel")}
              </Button>
              <Button
                variant="primary"
                onClick={handlePreview}
                disabled={rawText.trim().length === 0}
              >
                {t("smartImport.previewAction")}
              </Button>
            </div>
          </>
        )}
      </div>
    </Sheet>
  );
}
