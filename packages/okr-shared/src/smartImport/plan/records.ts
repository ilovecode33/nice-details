import type { SmartImportIssue } from "../types";

export const DEFAULT_WEIGHT = 5;
export const DEFAULT_STEP = 5;

export type PlainRecord = Record<string, unknown>;

export function isPlainRecord(value: unknown): value is PlainRecord {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function unwrapNested(record: PlainRecord, nestedKey: string): PlainRecord {
  const nested = record[nestedKey];
  if (!isPlainRecord(nested)) return record;
  return { ...nested, ...record };
}

export function isValidIsoDate(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

export function readOptionalNumber(
  record: PlainRecord,
  field: string,
  issues: SmartImportIssue[],
  context: { operationIndex: number; keyResultIndex?: number },
): number | undefined {
  const raw = record[field];
  if (raw === undefined || raw === null) return undefined;
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  issues.push({
    code: "invalidNumber",
    operationIndex: context.operationIndex,
    ...(context.keyResultIndex !== undefined ? { keyResultIndex: context.keyResultIndex } : {}),
    field,
  });
  return undefined;
}
