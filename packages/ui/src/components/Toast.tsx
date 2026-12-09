import { useCallback, useEffect, useRef, useState } from "react";
import styles from "./Toast.module.css";
import { feedbackReducer, feedbackSemantics } from "@ilovecode33/ui-core";
import type { FeedbackTone } from "@ilovecode33/ui-types";

import { X } from "lucide-react";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import { DEFAULT_TOAST_DURATION_MS } from "../hooks/useToast";
import { renderInPortal } from "./renderInPortal";

/** Fallback when `animationend` does not fire (jsdom, interrupted animations). */
const EXIT_FALLBACK_MS = 300;

/** Enter/leave phases; `leaving` keeps the message in the DOM while it animates out. */
type Phase = "shown" | "leaving" | "hidden";

/**
 * Conditionally rendered transient message with tone styling and optional
 * action/dismiss buttons. `visible` drives the transition: true animates the
 * toast in, false plays the leave animation and only then unmounts (instantly
 * under `prefers-reduced-motion`) and calls `onExited`, so a host can swap in
 * the next message without the two overlapping. Danger messages are announced
 * assertively. `message`, `actionLabel`, and `dismissLabel` (default 'Dismiss')
 * come from props. Positioned at the top on mobile and top-right on desktop;
 * hosts with a fixed top header can set `--toast-offset` on `:root` or
 * `document.body` to shift it clear. Portals to `document.body` so ancestor
 * `backdrop-filter` or `transform` never traps its fixed positioning.
 * Automatically calls `onDismiss` after `duration` ms (default 3000ms); pass
 * `duration={0}` when an external controller such as `useToast` owns the timer.
 */
export function Toast({
  tone = "info",
  message,
  visible,
  actionLabel,
  onAction,
  onDismiss,
  onExited,
  dismissLabel = "Dismiss",
  duration = DEFAULT_TOAST_DURATION_MS,
}: {
  tone?: FeedbackTone;
  message: string;
  visible: boolean;
  actionLabel?: string;
  onAction?: () => void;
  onDismiss?: () => void;
  /** Called once the leave animation finished and the toast unmounted. */
  onExited?: () => void;
  dismissLabel?: string;
  /** Auto-dismiss delay in milliseconds when `onDismiss` is provided; `0` disables it. */
  duration?: number;
}) {
  const [phase, setPhase] = useState<Phase>(visible ? "shown" : "hidden");
  const reducedMotion = usePrefersReducedMotion();
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;
  const onExitedRef = useRef(onExited);
  onExitedRef.current = onExited;
  const hasDismiss = Boolean(onDismiss);

  const completeExit = useCallback(() => {
    if (phaseRef.current !== "leaving") return;
    phaseRef.current = "hidden";
    setPhase("hidden");
    onExitedRef.current?.();
  }, []);

  useEffect(() => {
    if (visible) {
      setPhase("shown");
      return;
    }
    setPhase((prev) => (prev === "shown" ? "leaving" : prev));
  }, [visible]);

  useEffect(() => {
    if (!visible || !hasDismiss || duration <= 0 || !Number.isFinite(duration)) return;
    const timer = window.setTimeout(() => onDismissRef.current?.(), duration);
    return () => window.clearTimeout(timer);
  }, [visible, message, duration, hasDismiss]);

  useEffect(() => {
    if (phase !== "leaving") return;
    if (reducedMotion) {
      completeExit();
      return;
    }
    const timer = window.setTimeout(completeExit, EXIT_FALLBACK_MS);
    return () => window.clearTimeout(timer);
  }, [phase, reducedMotion, completeExit]);

  if (phase === "hidden") return null;
  const semantics = feedbackSemantics(
    feedbackReducer(
      { tone, message, visible, actionLabel },
      { type: "show", tone, message, actionLabel },
    ),
  );
  return renderInPortal(
    <div
      className={[styles["ui-toast"], styles[`is-${tone}`]].filter(Boolean).join(" ")}
      role={semantics.role}
      aria-live={tone === "danger" ? "assertive" : "polite"}
      data-phase={phase}
      onAnimationEnd={(event) => {
        if (event.target !== event.currentTarget) return;
        if (phase === "leaving") completeExit();
      }}
    >
      <span className={styles["ui-toast__dot"]} aria-hidden="true" />
      <span className={styles["ui-toast__message"]}>{message}</span>
      {actionLabel && (
        <button type="button" className={styles["ui-toast__action"]} onClick={onAction}>
          {actionLabel}
        </button>
      )}
      {onDismiss && (
        <button
          type="button"
          className={styles["ui-toast__dismiss"]}
          aria-label={dismissLabel}
          onClick={onDismiss}
        >
          <X />
        </button>
      )}
    </div>,
  );
}
