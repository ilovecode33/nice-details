export type FeedbackTone = "info" | "success" | "danger";

export interface FeedbackState {
  tone: FeedbackTone;
  message: string;
  visible: boolean;
  actionLabel?: string;
}

export type FeedbackEvent =
  | { type: "show"; tone: FeedbackTone; message: string; actionLabel?: string }
  | { type: "dismiss" };

/** One toast in a single-slot host. */
export interface ToastItem {
  /** React identity; a new id remounts the toast and replays the enter animation. */
  id: number;
  message: string;
  tone: FeedbackTone;
  /** How many identical requests this toast stands for, shown as `×N` above one. */
  count: number;
}

/** `hidden` mounts nothing, `shown` is visible, `leaving` plays the exit animation. */
export type ToastPhase = "hidden" | "shown" | "leaving";

/** Machine context shared by `toastMachine`; `phase` is the machine state. */
export interface ToastContext {
  /** Mounted toast; kept during `leaving` so its message stays readable. */
  current: ToastItem | null;
  /** Replacement waiting for the exit animation to finish. */
  pending: ToastItem | null;
  /** Changes whenever the visible toast (re)starts its countdown. */
  revision: number;
  /** Monotonic id source for new toasts. */
  nextId: number;
}

export type ToastEvent =
  | { type: "show"; message: string; tone?: FeedbackTone }
  | { type: "timeout" }
  | { type: "dismiss" }
  | { type: "exited" };
