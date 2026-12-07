import type { SmartImportIssue } from "@ilovecode33/okr-shared";

type Translate = (key: string, params?: Record<string, string | number>) => string;

/** Converts a machine-readable `SmartImportIssue` into a localized error message. */
export function formatSmartImportIssue(issue: SmartImportIssue, t: Translate): string {
  const index = issue.operationIndex ?? 1;
  const krIndex = issue.keyResultIndex ?? 1;
  const id = issue.targetId ?? "";
  const field = issue.field ?? "";

  switch (issue.code) {
    case "empty":
      return t("smartImport.error.empty");
    case "invalidJson":
      return t("smartImport.error.invalidJson");
    case "invalidFormat":
      return t("smartImport.error.invalidFormat");
    case "emptyOperations":
      return t("smartImport.error.emptyOperations");
    case "invalidOperation":
      return t("smartImport.error.invalidOperation", { index });
    case "unknownAction":
      return t("smartImport.error.unknownAction", { index });
    case "missingObjectiveId":
      return t("smartImport.error.missingObjectiveId", { index });
    case "objectiveNotFound":
      return t("smartImport.error.objectiveNotFound", { index, id });
    case "duplicateObjectiveTarget":
      return t("smartImport.error.duplicateObjectiveTarget", { index, id });
    case "missingTitle":
      return issue.keyResultIndex !== undefined
        ? t("smartImport.error.missingKrTitle", { index, krIndex })
        : t("smartImport.error.missingTitle", { index });
    case "invalidDate":
      return t("smartImport.error.invalidDate", { index });
    case "invalidDateOrder":
      return t("smartImport.error.invalidDateOrder", { index });
    case "invalidKeyResults":
      return t("smartImport.error.invalidKeyResults", { index });
    case "invalidKeyResultAction":
      return t("smartImport.error.invalidKeyResultAction", { index, krIndex });
    case "missingKeyResultId":
      return t("smartImport.error.missingKeyResultId", { index, krIndex });
    case "keyResultNotFound":
      return t("smartImport.error.keyResultNotFound", { index, krIndex, id });
    case "duplicateKeyResultTarget":
      return t("smartImport.error.duplicateKeyResultTarget", { index, krIndex, id });
    case "invalidNumber":
      return issue.keyResultIndex !== undefined
        ? t("smartImport.error.invalidKrNumber", { index, krIndex, field })
        : t("smartImport.error.invalidNumber", { index, field });
    case "noChanges":
      return t("smartImport.error.noChanges");
  }
}
