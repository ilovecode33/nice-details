import { createMachine, type Machine } from "@ilovecode33/state-machine";
import type {
  FeedbackEvent,
  FeedbackState,
  FeedbackTone,
  PortableComponent,
  Semantics,
  ToastContext,
  ToastEvent,
  ToastItem,
  ToastPhase,
} from "@ilovecode33/ui-types";

/**
 * Presentational reducer for one notification: `show` replaces tone, message,
 * and optional action label and marks the feedback visible; `dismiss` only
 * clears visibility, keeping the last message. It holds no queue — a host that
 * needs to sequence messages uses `toastMachine` instead.
 */
export function feedbackReducer(state: FeedbackState, event: FeedbackEvent): FeedbackState {
  switch (event.type) {
    case "show":
      return {
        tone: event.tone,
        message: event.message,
        visible: true,
        actionLabel: event.actionLabel,
      };
    case "dismiss":
      return { ...state, visible: false };
  }
}

/**
 * Map feedback state to an ARIA live role: `alert` for `danger`, `status` for all
 * other tones, with the message as label. Visibility is not encoded here.
 */
export function feedbackSemantics(state: FeedbackState): Semantics {
  return { role: state.tone === "danger" ? "alert" : "status", label: state.message };
}

/** Portable definition of Toast/Banner: initial state, reducer, and role mapping. */
export const feedbackContract: PortableComponent<FeedbackState, FeedbackEvent> = {
  name: "Toast / Banner",
  swiftUI: "Overlay with accessibility announcement",
  initial: () => ({ tone: "info", message: "", visible: false }),
  reduce: feedbackReducer,
  semantics: feedbackSemantics,
};

export type ToastMachine = Machine<ToastPhase, ToastContext, ToastEvent>;

function sameRequest(item: ToastItem | null, message: string, tone: FeedbackTone): boolean {
  return item !== null && item.message === message && item.tone === tone;
}

/** The item a `show` event asks for, before any merging. */
function requestOf(context: ToastContext, event: { message: string; tone?: FeedbackTone }) {
  const tone = event.tone ?? "info";
  const id = context.nextId + 1;
  return { tone, item: { id, message: event.message, tone, count: 1 } };
}

/**
 * Queue a replacement while the current toast animates out. Repeating the
 * message that is already queued counts it instead of queueing it twice, so
 * rapid identical saves never stack.
 */
function enqueue(
  context: ToastContext,
  event: { message: string; tone?: FeedbackTone },
): ToastContext {
  const { item } = requestOf(context, event);
  if (sameRequest(context.pending, item.message, item.tone)) {
    const pending = context.pending as ToastItem;
    return { ...context, pending: { ...pending, count: pending.count + 1 } };
  }
  return { ...context, pending: item, nextId: item.id };
}

/**
 * Single-slot toast lifecycle for a host that owns the countdown and the enter
 * and leave animations:
 *
 * - `hidden → shown` on the first `show`;
 * - `show` while `shown` with the same message and tone merges into the current
 *   toast and counts the repeat (`revision` restarts the countdown);
 * - `show` while `shown` with a different message moves to `leaving` and keeps
 *   the request as `pending`, so the two messages never overlap;
 * - `leaving → shown` when `exited` arrives with a pending request, otherwise
 *   `leaving → hidden`;
 * - `timeout` and `dismiss` both start the leave animation.
 *
 * `phase` is the machine state; `current`, `pending`, and `revision` are the
 * context the renderer reads.
 */
export const toastMachine: ToastMachine = createMachine<ToastPhase, ToastContext, ToastEvent>({
  initial: "hidden",
  context: () => ({ current: null, pending: null, revision: 0, nextId: 0 }),
  states: {
    hidden: {
      on: {
        show: {
          target: "shown",
          action: (context, event) => {
            const { item } = requestOf(context, event);
            return {
              current: item,
              pending: null,
              revision: context.revision + 1,
              nextId: item.id,
            };
          },
        },
      },
    },
    shown: {
      on: {
        show: [
          {
            guard: (context, event) =>
              sameRequest(context.current, event.message, event.tone ?? "info"),
            action: (context) => {
              const current = context.current as ToastItem;
              return {
                ...context,
                current: { ...current, count: current.count + 1 },
                revision: context.revision + 1,
              };
            },
          },
          {
            target: "leaving",
            action: enqueue,
          },
        ],
        timeout: { target: "leaving" },
        dismiss: { target: "leaving" },
      },
    },
    leaving: {
      on: {
        show: [
          {
            // A repeat of the toast that is fading out brings it back instead
            // of replaying it, unless another message is already queued.
            guard: (context, event) =>
              context.pending === null &&
              sameRequest(context.current, event.message, event.tone ?? "info"),
            target: "shown",
            action: (context) => {
              const current = context.current as ToastItem;
              return {
                ...context,
                current: { ...current, count: current.count + 1 },
                revision: context.revision + 1,
              };
            },
          },
          { action: enqueue },
        ],
        exited: [
          {
            target: "shown",
            guard: (context) => context.pending !== null,
            action: (context) => ({
              current: context.pending,
              pending: null,
              revision: context.revision + 1,
              nextId: context.nextId,
            }),
          },
          {
            target: "hidden",
            action: (context) => ({
              current: null,
              pending: null,
              revision: context.revision,
              nextId: context.nextId,
            }),
          },
        ],
      },
    },
  },
});
