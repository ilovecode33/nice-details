import { useCallback, useEffect, useRef, useState } from 'react';

const DEFAULT_DURATION = 4000;

export interface ToastItem {
  /** React identity: a new id means a new toast element and a fresh enter animation. */
  id: number;
  message: string;
}

export interface ToastController {
  /** The mounted toast, or `null` when nothing is on screen. */
  toast: ToastItem | null;
  /** Drives the enter (true) and leave (false) animation of `toast`. */
  visible: boolean;
  /**
   * Ask for a message. An identical message that is already on screen is the
   * same toast: it stays put and its countdown restarts. A different message
   * replaces the current one after the leave animation; when several arrive
   * while one is leaving, only the last one is kept.
   */
  show: (message: string) => void;
  /** Hide the current toast now; a queued replacement still shows afterwards. */
  dismiss: () => void;
  /** Wire to `onExited` so the next message starts after the current one left. */
  handleExited: () => void;
}

interface ToastState {
  current: ToastItem | null;
  visible: boolean;
  /** Bumped when an identical message restarts the countdown. */
  revision: number;
}

const IDLE: ToastState = { current: null, visible: false, revision: 0 };

/**
 * One slot for transient feedback: identical messages merge, different messages
 * replace the current toast once it has animated out, and only one toast is ever
 * on screen. The timer lives here while `Toast` owns the enter/leave animation.
 */
export function useToast(duration = DEFAULT_DURATION): ToastController {
  const [state, setState] = useState<ToastState>(IDLE);
  const stateRef = useRef(state);
  stateRef.current = state;
  const pendingRef = useRef<ToastItem | null>(null);
  const nextIdRef = useRef(0);

  useEffect(() => {
    if (!state.visible) return;
    const timer = setTimeout(
      () => setState((prev) => ({ ...prev, visible: false })),
      duration,
    );
    return () => clearTimeout(timer);
  }, [state.visible, state.current?.id, state.revision, duration]);

  const show = useCallback((message: string) => {
    const current = stateRef.current;
    if (current.visible && current.current?.message === message) {
      // Same toast: keep it on screen and restart its countdown.
      setState((prev) => ({ ...prev, revision: prev.revision + 1 }));
      return;
    }
    nextIdRef.current += 1;
    const item: ToastItem = { id: nextIdRef.current, message };
    if (current.visible) {
      pendingRef.current = item;
      setState((prev) => ({ ...prev, visible: false }));
      return;
    }
    if (current.current) {
      // Already leaving: the newest request wins the next slot.
      pendingRef.current = item;
      return;
    }
    setState((prev) => ({
      current: item,
      visible: true,
      revision: prev.revision + 1,
    }));
  }, []);

  const dismiss = useCallback(() => {
    setState((prev) => (prev.visible ? { ...prev, visible: false } : prev));
  }, []);

  const handleExited = useCallback(() => {
    const next = pendingRef.current;
    pendingRef.current = null;
    setState((prev) => ({
      current: next,
      visible: next !== null,
      revision: next ? prev.revision + 1 : prev.revision,
    }));
  }, []);

  return {
    toast: state.current,
    visible: state.visible,
    show,
    dismiss,
    handleExited,
  };
}
