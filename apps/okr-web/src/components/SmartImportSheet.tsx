import { useState } from "react";
import { Button, Sheet, TextArea } from "@ilovecode33/ui";
import {
  filterSmartImportPlan,
  planSmartImport,
  smartImportChangeKey,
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

/** Two-step sheet to paste AI JSON, preview & cherry-pick OKR changes, and confirm applying them. */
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
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(() => new Set());

  function handlePreview() {
    const result = planSmartImport(state, rawText);
    if (!result.ok) {
      setIssues(result.issues);
      setPlan(null);
      setSelectedKeys(new Set());
      return;
    }
    setIssues([]);
    setPlan(result.plan);
    setSelectedKeys(new Set(result.plan.changes.map(smartImportChangeKey)));
  }

  function handleToggleKey(key: string, checked: boolean) {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (checked) next.add(key);
      else next.delete(key);
      return next;
    });
  }

  function handleToggleAll(checked: boolean) {
    if (!plan) return;
    setSelectedKeys(checked ? new Set(plan.changes.map(smartImportChangeKey)) : new Set());
  }

  function handleConfirm() {
    if (!plan) return;
    const filtered = filterSmartImportPlan(state, plan, selectedKeys);
    if (!filtered) return;
    onConfirm(filtered.nextState);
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
            <SmartImportPreview
              plan={plan}
              selectedKeys={selectedKeys}
              onToggleKey={handleToggleKey}
              onToggleAll={handleToggleAll}
            />
            <div className={styles.actions}>
              <Button variant="secondary" onClick={() => setPlan(null)}>
                {t("smartImport.backToEdit")}
              </Button>
              <Button variant="primary" onClick={handleConfirm} disabled={selectedKeys.size === 0}>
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
