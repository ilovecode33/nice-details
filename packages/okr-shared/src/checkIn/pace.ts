import type { PeriodProgress } from "../period";

/** Pace classification comparing completion progress against elapsed period time. */
export type PaceStatus = "completed" | "not_started" | "ahead" | "on_track" | "behind" | "at_risk";

export interface PaceAssessment {
  status: PaceStatus;
  /** Completion percentage minus elapsed time percentage (positive = ahead). */
  deltaPercent: number;
}

/**
 * Evaluates whether progress is on pace with the objective's elapsed window.
 * Thresholds: >= +10% ahead, >= -10% on_track, >= -25% behind, < -25% at_risk.
 */
export function evaluatePace(progress01: number, timing: PeriodProgress): PaceAssessment {
  const progressPercent = Math.round(progress01 * 100);
  if (progressPercent >= 100) {
    return { status: "completed", deltaPercent: progressPercent - timing.percent };
  }
  if (timing.status === "upcoming") {
    return { status: "not_started", deltaPercent: progressPercent };
  }
  if (timing.status === "ended") {
    return { status: "at_risk", deltaPercent: progressPercent - 100 };
  }
  const deltaPercent = progressPercent - timing.percent;
  if (deltaPercent >= 10) return { status: "ahead", deltaPercent };
  if (deltaPercent >= -10) return { status: "on_track", deltaPercent };
  if (deltaPercent >= -25) return { status: "behind", deltaPercent };
  return { status: "at_risk", deltaPercent };
}
