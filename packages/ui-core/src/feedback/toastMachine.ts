import { createMachine, type Machine } from "@ilovecode33/state-machine";
import type {
  FeedbackTone,
  ToastContext,
  ToastEvent,
  ToastItem,
  ToastPhase,
} from "@ilovecode33/ui-types";

export type ToastMachine = Machine<ToastPhase, ToastContext, ToastEvent>;

function sameRequest(item: ToastItem | null, message: string, tone: FeedbackTone): boolean {
  return item !== null && item.message === message && item.tone === tone;
}

function requestOf(context: ToastContext, event: { message: string; tone?: FeedbackTone }) {
  const tone = event.tone ?? "info";
  const id = context.nextId + 1;
  return { tone, item: { id, message: event.message, tone, count: 1 } };
}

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

/** Single-slot toast lifecycle for a host owning the timer and enter/leave transitions. */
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
