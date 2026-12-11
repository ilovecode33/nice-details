import { quarterLabel } from "../../period";
import type { KeyResult, Objective } from "../../types";
import type { SmartImportIssue } from "../types";
import { resolveCreateDates } from "./dates";
import { buildNewKeyResult } from "./keyResult";
import { isPlainRecord, unwrapNested, type PlainRecord } from "./records";

export function planCreateOperation(
  raw: PlainRecord,
  operationIndex: number,
  today: string,
  nowIso: string,
  createId: () => string,
  issues: SmartImportIssue[],
): Objective | null {
  const data = unwrapNested(raw, "objective");
  const title = typeof data.title === "string" ? data.title.trim() : "";
  if (!title) {
    issues.push({ code: "missingTitle", operationIndex, field: "title" });
    return null;
  }

  const dates = resolveCreateDates(data, today, operationIndex, issues);
  if (!dates) return null;

  const note = typeof data.note === "string" ? data.note.trim() : "";
  const keyResults: KeyResult[] = [];

  if (data.keyResults !== undefined && data.keyResults !== null) {
    if (!Array.isArray(data.keyResults)) {
      issues.push({ code: "invalidKeyResults", operationIndex });
      return null;
    }
    data.keyResults.forEach((item, index) => {
      const keyResultIndex = index + 1;
      if (!isPlainRecord(item)) {
        issues.push({ code: "invalidKeyResults", operationIndex, keyResultIndex });
        return;
      }
      const created = buildNewKeyResult(
        item,
        operationIndex,
        keyResultIndex,
        nowIso,
        createId,
        issues,
      );
      if (created) keyResults.push(created);
    });
  }

  return {
    id: createId(),
    title,
    note,
    period: quarterLabel(dates.startDate),
    startDate: dates.startDate,
    endDate: dates.endDate,
    keyResults,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}
