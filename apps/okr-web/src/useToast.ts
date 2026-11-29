import { useCallback, useEffect, useRef, useState } from 'react';

const DEFAULT_DURATION = 4000;

export interface ToastController {
  /** Current message, or `''` while nothing is shown. */
  message: string;
  visible: boolean;
  /** Replaces any visible message and restarts the auto-dismiss timer. */
  show: (message: string) => void;
  dismiss: () => void;
}

interface ToastEntry {
  id: number;
  message: string;
}

/**
 * Transient message state for one toast. Each `show` call restarts the timer, so
 * saving twice in a row still gives fresh feedback.
 */
export function useToast(duration = DEFAULT_DURATION): ToastController {
  const [entry, setEntry] = useState<ToastEntry | null>(null);
  const nextId = useRef(0);

  useEffect(() => {
    if (!entry) return;
    const timer = setTimeout(() => setEntry(null), duration);
    return () => clearTimeout(timer);
  }, [entry, duration]);

  const show = useCallback((message: string) => {
    nextId.current += 1;
    setEntry({ id: nextId.current, message });
  }, []);

  const dismiss = useCallback(() => setEntry(null), []);

  return {
    message: entry?.message ?? '',
    visible: entry !== null,
    show,
    dismiss,
  };
}
