import { addMonths, quarterRange } from "../../period";
import type { SmartImportIssue } from "../types";
import { isValidIsoDate, type PlainRecord } from "./records";

export function resolveCreateDates(
  data: PlainRecord,
  today: string,
  operationIndex: number,
  issues: SmartImportIssue[],
): { startDate: string; endDate: string } | null {
  const hasStart = data.startDate !== undefined && data.startDate !== null && data.startDate !== "";
  const hasEnd = data.endDate !== undefined && data.endDate !== null && data.endDate !== "";

  let startDate: string;
  let endDate: string;

  if (!hasStart && !hasEnd) {
    const fromPeriod = typeof data.period === "string" ? quarterRange(data.period) : null;
    startDate = fromPeriod?.startDate ?? today;
    endDate = fromPeriod?.endDate ?? addMonths(startDate, 2);
    return { startDate, endDate };
  }

  if (hasStart) {
    if (!isValidIsoDate(data.startDate)) {
      issues.push({ code: "invalidDate", operationIndex, field: "startDate" });
      return null;
    }
    startDate = data.startDate;
  } else {
    startDate = today;
  }

  if (hasEnd) {
    if (!isValidIsoDate(data.endDate)) {
      issues.push({ code: "invalidDate", operationIndex, field: "endDate" });
      return null;
    }
    endDate = data.endDate;
  } else {
    endDate = addMonths(startDate, 2);
  }

  if (endDate < startDate) {
    issues.push({ code: "invalidDateOrder", operationIndex });
    return null;
  }

  return { startDate, endDate };
}
