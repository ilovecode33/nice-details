import { createMachine, type Machine } from "@ilovecode33/state-machine";
import { deleteJournalEntry, deleteObjective } from "../merge";
import { createSampleState } from "../sample";
import type { OKRState } from "../types";
import {
  mergeEditedJournalEntry,
  mergeEditedObjective,
  patchKeyResultValue,
  resetContext,
  resolveViewFilters,
} from "./mutations";
import {
  ALL_PERIODS,
  type OkrStoreContext,
  type OkrStoreEvent,
  type OkrStoreSnapshot,
  type OkrStoreStatus,
} from "./types";

const resetTransition = {
  target: "loading" as const,
  action: (context: OkrStoreContext) => resetContext(context.attempt),
};

/**
 * Pure lifecycle & mutation state machine for OKR document storage:
 * - `loading -> ready` hydrates state, onboarding, and validated view filters cleanly.
 * - `loading -> error` surfaces storage failures; `error -> loading` retries cleanly.
 * - Mutations in `ready` advance monotonic revisions so persistence skips hydration.
 */
export const okrStoreMachine: Machine<OkrStoreStatus, OkrStoreContext, OkrStoreEvent> =
  createMachine<OkrStoreStatus, OkrStoreContext, OkrStoreEvent>({
    initial: "loading",
    context: () => resetContext(0),
    states: {
      loading: {
        on: {
          loadReset: resetTransition,
          loadSucceeded: {
            target: "ready",
            action: (context, event) => {
              const { period, sort } = resolveViewFilters(event.state, event.view);
              return {
                ...context,
                state: event.state,
                onboarding: event.onboarding,
                period,
                sort,
                loadError: null,
                saveError: null,
                stateRevision: 0,
                viewRevision: 0,
              };
            },
          },
          loadFailed: {
            target: "error",
            action: (context, event) => ({
              ...context,
              state: null,
              loadError: event.error,
            }),
          },
        },
      },
      error: {
        on: {
          loadReset: resetTransition,
          retry: {
            target: "loading",
            action: (context) => resetContext(context.attempt + 1),
          },
        },
      },
      ready: {
        on: {
          loadReset: resetTransition,
          acceptWelcome: {
            action: (context, event) => ({
              ...context,
              onboarding: { status: "ok", value: event.record },
            }),
          },
          setPeriod: {
            action: (context, event) => ({
              ...context,
              period: event.period,
              viewRevision: context.viewRevision + 1,
            }),
          },
          setSort: {
            action: (context, event) => ({
              ...context,
              sort: event.sort,
              viewRevision: context.viewRevision + 1,
            }),
          },
          replaceState: {
            action: (context, event) => ({
              ...context,
              state: event.state,
              stateRevision: context.stateRevision + 1,
            }),
          },
          updateKeyResult: {
            guard: (context) => context.state !== null,
            action: (context, event) => ({
              ...context,
              state: patchKeyResultValue(
                context.state as OKRState,
                event.objectiveId,
                event.krId,
                event.current,
                event.now,
                event.confidence,
              ),
              stateRevision: context.stateRevision + 1,
            }),
          },
          saveObjective: {
            guard: (context) => context.state !== null,
            action: (context, event) => ({
              ...context,
              state: mergeEditedObjective(context.state as OKRState, event.objective, event.now),
              stateRevision: context.stateRevision + 1,
            }),
          },
          removeObjective: {
            guard: (context) => context.state !== null,
            action: (context, event) => ({
              ...context,
              state: deleteObjective(context.state as OKRState, event.id),
              stateRevision: context.stateRevision + 1,
            }),
          },
          saveJournalEntry: {
            guard: (context) => context.state !== null,
            action: (context, event) => {
              const prev = context.state as OKRState;
              const next = mergeEditedJournalEntry(prev, event.entry, event.now);
              if (next === prev) return context;
              return {
                ...context,
                state: next,
                stateRevision: context.stateRevision + 1,
              };
            },
          },
          removeJournalEntry: {
            guard: (context) => context.state !== null,
            action: (context, event) => ({
              ...context,
              state: deleteJournalEntry(context.state as OKRState, event.id),
              stateRevision: context.stateRevision + 1,
            }),
          },
          saveUserName: {
            guard: (context, event) =>
              context.state !== null && (context.state.profile?.name?.trim() ?? "") !== event.name,
            action: (context, event) => ({
              ...context,
              state: {
                ...(context.state as OKRState),
                profile: { name: event.name, updatedAt: event.now },
              },
              stateRevision: context.stateRevision + 1,
            }),
          },
          resetToSample: {
            action: (context) => ({
              ...context,
              state: createSampleState(),
              saveError: null,
              period: ALL_PERIODS,
              sort: "updated",
              stateRevision: context.stateRevision + 1,
              viewRevision: context.viewRevision + 1,
            }),
          },
          saveSucceeded: {
            action: (context) => ({ ...context, saveError: null }),
          },
          saveFailed: {
            action: (context, event) => ({ ...context, saveError: event.error }),
          },
        },
      },
    },
  });

/** Creates the initial snapshot for `useReducer`. */
export function createInitialStoreSnapshot(): OkrStoreSnapshot {
  return {
    status: okrStoreMachine.initial,
    context: okrStoreMachine.createContext(),
  };
}

/** React reducer adapter around `okrStoreMachine`. */
export function reduceOkrStore(snapshot: OkrStoreSnapshot, event: OkrStoreEvent): OkrStoreSnapshot {
  const next = okrStoreMachine.transition(snapshot.status, snapshot.context, event);
  if (next.state === snapshot.status && next.context === snapshot.context) {
    return snapshot;
  }
  return { status: next.state, context: next.context };
}
