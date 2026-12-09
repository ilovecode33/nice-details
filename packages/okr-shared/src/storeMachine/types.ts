import type { JournalEntry } from "../journal";
import type { KeyResult, KeyResultConfidence, Objective, ObjectiveSort, OKRState } from "../types";
import type { OnboardingRead, StoredOnboarding } from "../onboarding";
import type { StoredView } from "../syncSchemas";

export const ALL_PERIODS = "all";

export type OkrStoreStatus = "loading" | "error" | "ready";

export interface OkrStoreContext {
  state: OKRState | null;
  onboarding: OnboardingRead;
  period: string;
  sort: ObjectiveSort;
  loadError: string | null;
  saveError: string | null;
  attempt: number;
  /** Monotonic counters so persistence effects skip initial hydration without refs. */
  stateRevision: number;
  viewRevision: number;
}

export type OkrStoreEvent =
  | { type: "loadReset" }
  | { type: "retry" }
  | {
      type: "loadSucceeded";
      state: OKRState;
      view: StoredView | null;
      onboarding: OnboardingRead;
    }
  | { type: "loadFailed"; error: string }
  | { type: "acceptWelcome"; record: StoredOnboarding }
  | { type: "setPeriod"; period: string }
  | { type: "setSort"; sort: ObjectiveSort }
  | { type: "replaceState"; state: OKRState }
  | {
      type: "updateKeyResult";
      objectiveId: string;
      krId: string;
      current: number;
      confidence?: KeyResultConfidence;
      now: string;
    }
  | { type: "saveObjective"; objective: Objective; now: string }
  | { type: "removeObjective"; id: string }
  | { type: "saveJournalEntry"; entry: JournalEntry; now: string }
  | { type: "removeJournalEntry"; id: string }
  | { type: "saveUserName"; name: string; now: string }
  | { type: "resetToSample" }
  | { type: "saveSucceeded" }
  | { type: "saveFailed"; error: string };

export interface OkrStoreSnapshot {
  status: OkrStoreStatus;
  context: OkrStoreContext;
}

export type { KeyResult };
