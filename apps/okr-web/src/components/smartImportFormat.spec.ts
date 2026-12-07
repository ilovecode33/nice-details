import { describe, expect, test } from "vitest";
import type { SmartImportIssue, SmartImportIssueCode } from "@ilovecode33/okr-shared";
import { DICTIONARIES, interpolate } from "../i18n";
import { formatSmartImportIssue } from "./smartImportFormat";

const t = (key: string, params?: Record<string, string | number>) =>
  interpolate(DICTIONARIES.en[key] ?? key, params);

const ALL_CODES: SmartImportIssueCode[] = [
  "empty",
  "invalidJson",
  "invalidFormat",
  "emptyOperations",
  "invalidOperation",
  "unknownAction",
  "missingObjectiveId",
  "objectiveNotFound",
  "duplicateObjectiveTarget",
  "missingTitle",
  "invalidDate",
  "invalidDateOrder",
  "invalidKeyResults",
  "invalidKeyResultAction",
  "missingKeyResultId",
  "keyResultNotFound",
  "duplicateKeyResultTarget",
  "invalidNumber",
  "noChanges",
];

describe("formatSmartImportIssue", () => {
  test("produces a localized message without raw keys for every issue code", () => {
    for (const code of ALL_CODES) {
      const issue: SmartImportIssue = {
        code,
        operationIndex: 2,
        targetId: "obj-9",
        field: "target",
      };
      const message = formatSmartImportIssue(issue, t);
      expect(message).toBeTruthy();
      expect(message).not.toContain("smartImport.error.");
    }

    expect(
      formatSmartImportIssue({ code: "missingTitle", operationIndex: 1, keyResultIndex: 2 }, t),
    ).toContain("key result #2");
    expect(
      formatSmartImportIssue(
        { code: "invalidNumber", operationIndex: 1, keyResultIndex: 2, field: "weight" },
        t,
      ),
    ).toContain("weight");
  });
});
