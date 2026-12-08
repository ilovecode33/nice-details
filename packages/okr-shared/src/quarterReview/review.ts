import { CURRENT_JOURNAL_SCHEMA_VERSION, type JournalEntry, type JournalLink } from "../journal";
import { newId, objectiveProgress } from "../math";
import { objectiveQuarters, quarterRange, toDateOnly } from "../period";
import type { Objective, OKRState } from "../types";

export interface QuarterReviewItem {
  objective: Objective;
  /** Completion ratio from 0 to 1. */
  progress: number;
  /** Standard OKR 0.0–1.0 score rounded to one decimal place. */
  score: number;
  completed: boolean;
}

export interface QuarterReviewSummary {
  period: string;
  nextPeriod: string;
  nextStartDate: string;
  nextEndDate: string;
  items: QuarterReviewItem[];
  averageScore: number;
  completedCount: number;
}

export interface ApplyQuarterReviewOptions {
  period: string;
  reflectionTitle?: string;
  reflectionBody?: string;
  saveJournal: boolean;
  rolloverIds: readonly string[];
  now?: Date | string;
  createId?: () => string;
}

export interface ApplyQuarterReviewResult {
  nextState: OKRState;
  rolledOverCount: number;
  journalCreated: boolean;
}

/** Computes the immediately following quarter label (e.g. `"2026 Q4"` -> `"2027 Q1"`). */
export function nextQuarterLabel(period: string): string {
  const match = period.trim().match(/^(\d{4})\s+Q([1-4])$/i);
  if (!match) return period;
  const year = Number(match[1]);
  const quarter = Number(match[2]);
  return quarter === 4 ? `${year + 1} Q1` : `${year} Q${quarter + 1}`;
}

/** Builds review metrics and rollover metadata for every objective touching `period`. */
export function buildQuarterReview(
  objectives: readonly Objective[],
  period: string,
): QuarterReviewSummary {
  const nextPeriod = nextQuarterLabel(period);
  const nextRange = quarterRange(nextPeriod) ??
    quarterRange(period) ?? {
      startDate: "2027-01-01",
      endDate: "2027-03-31",
    };
  const matching = objectives.filter((item) => objectiveQuarters(item).includes(period));
  const items: QuarterReviewItem[] = matching.map((objective) => {
    const progress = objectiveProgress(objective);
    const score = Math.round(progress * 10) / 10;
    return {
      objective,
      progress,
      score,
      completed: progress >= 1,
    };
  });
  const averageScore =
    items.length > 0
      ? Math.round((items.reduce((sum, item) => sum + item.score, 0) / items.length) * 10) / 10
      : 0;
  const completedCount = items.filter((item) => item.completed).length;

  return {
    period,
    nextPeriod,
    nextStartDate: nextRange.startDate,
    nextEndDate: nextRange.endDate,
    items,
    averageScore,
    completedCount,
  };
}

/**
 * Applies a quarter review: optionally writes a reflection journal entry linked
 * to every reviewed objective, and clones selected incomplete objectives into
 * the next quarter with fresh IDs and reset key result progress.
 */
export function applyQuarterReview(
  state: OKRState,
  options: ApplyQuarterReviewOptions,
): ApplyQuarterReviewResult {
  const summary = buildQuarterReview(state.objectives, options.period);
  const nowDate = options.now ? new Date(options.now) : new Date();
  const nowIso = Number.isNaN(nowDate.getTime()) ? new Date().toISOString() : nowDate.toISOString();
  const today = toDateOnly(options.now ?? nowDate);
  const createId = options.createId ?? newId;

  const rolloverSet = new Set(options.rolloverIds);
  const rolledOver: Objective[] = [];

  for (const item of summary.items) {
    if (!rolloverSet.has(item.objective.id)) continue;
    const source = item.objective;
    rolledOver.push({
      id: createId(),
      title: source.title,
      note: source.note,
      period: summary.nextPeriod,
      startDate: summary.nextStartDate,
      endDate: summary.nextEndDate,
      keyResults: source.keyResults.map((kr) => ({
        id: createId(),
        title: kr.title,
        ...(kr.description ? { description: kr.description } : {}),
        start: kr.start,
        target: kr.target,
        current: kr.start,
        weight: kr.weight,
        ...(kr.step !== undefined ? { step: kr.step } : {}),
        updatedAt: nowIso,
      })),
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  }

  let nextJournals = state.journals;
  let journalCreated = false;
  const trimmedBody = options.reflectionBody?.trim() ?? "";
  const trimmedTitle = options.reflectionTitle?.trim() ?? "";

  if (options.saveJournal && (trimmedBody || trimmedTitle)) {
    const links: JournalLink[] = summary.items.map((item) => ({
      type: "objective",
      objectiveId: item.objective.id,
    }));
    const entry: JournalEntry = {
      schemaVersion: CURRENT_JOURNAL_SCHEMA_VERSION,
      id: createId(),
      date: today,
      title: trimmedTitle,
      body: trimmedBody,
      links,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    nextJournals = [...(state.journals ?? []), entry];
    journalCreated = true;
  }

  const nextState: OKRState = {
    ...state,
    objectives: [...state.objectives, ...rolledOver],
    ...(nextJournals ? { journals: nextJournals } : {}),
  };

  return {
    nextState,
    rolledOverCount: rolledOver.length,
    journalCreated,
  };
}
