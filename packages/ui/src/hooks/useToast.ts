import { useCallback, useEffect, useRef, useState } from 'react';
import { toastMachine } from '@ilovecode33/ui-core';
import type {
  FeedbackTone,
  ToastContext,
  ToastEvent,
  ToastItem,
  ToastPhase,
} from '@ilovecode33/ui-types';

/** How long a toast stays on screen before it starts to leave. */
export const DEFAULT_TOAST_DURATION_MS = 4000;

export interface ToastController {
  /** The mounted toast, or `null` when nothing is on screen. */
  toast: ToastItem | null;
  /** `true` while the toast is shown; `false` while it animates out. */
  visible: boolean;
  /**
   * Ask for a message. An identical message that is already on screen (or is
   * fading out) is the same toast: it stays put, its `count` grows, and its
   * countdown restarts. A different message replaces the current one after the
   * leave animation; when several arrive while one is leaving, the last wins.
   */
  show: (message: string, tone?: FeedbackTone) => void;
  /** Start the leave animation; a queued replacement still shows afterwards. */
  dismiss: () => void;
  /** Wire to `Toast`'s `onExited` so the next message starts after this one left. */
  handleExited: () => void;
}

interface MachineSnapshot {
  state: ToastPhase;
  context: ToastContext;
}

/**
 * Single-slot toast host: owns the countdown and drives `Toast` through its
 * enter and leave animation. The lifecycle lives in `toastMachine`
 * (`@ilovecode33/ui-core`); this hook only interprets it. The message is the
 * toast's identity, `toast.id` is its React identity, and `toast.count` is the
 * number of identical requests it stands for.
 */
export function useToast(duration = DEFAULT_TOAST_DURATION_MS): ToastController {
  const machineRef = useRef<MachineSnapshot | null>(null);
  if (machineRef.current === null) {
    machineRef.current = {
      state: toastMachine.initial,
      context: toastMachine.createContext(),
    };
  }
  const [snapshot, setSnapshot] = useState<MachineSnapshot>(
    () => machineRef.current as MachineSnapshot,
  );

  const send = useCallback((event: ToastEvent) => {
    const current = machineRef.current as MachineSnapshot;
    const next = toastMachine.transition(current.state, current.context, event);
    machineRef.current = next;
    setSnapshot(next);
  }, []);

  const visible = snapshot.state === 'shown';
  const revision = snapshot.context.revision;
  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(() => send({ type: 'timeout' }), duration);
    return () => clearTimeout(timer);
  }, [visible, revision, duration, send]);

  const show = useCallback(
    (message: string, tone?: FeedbackTone) => send({ type: 'show', message, tone }),
    [send],
  );
  const dismiss = useCallback(() => send({ type: 'dismiss' }), [send]);
  const handleExited = useCallback(() => send({ type: 'exited' }), [send]);

  return { toast: snapshot.context.current, visible, show, dismiss, handleExited };
}
