import { useCallback, useEffect, useRef, useState, type TransitionEvent } from "react";
import { usePrefersReducedMotion } from "../usePrefersReducedMotion";
import { isDesktopViewport } from "./dragDom";

const EXIT_FALLBACK_MS = 300;

export type ModalExitPhase = "open" | "closing" | "closed";

/**
 * Keeps a mobile bottom-sheet modal mounted in `"closing"` while its slide-down
 * transition runs after `open` becomes `false`. Skips the exit animation on
 * desktop viewports or when `prefers-reduced-motion` is enabled.
 */
export function useModalExitPhase(open: boolean) {
  const reducedMotion = usePrefersReducedMotion();
  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;

  const [phase, setPhase] = useState<ModalExitPhase>(open ? "open" : "closed");
  const phaseRef = useRef<ModalExitPhase>(phase);
  phaseRef.current = phase;

  const finishClose = useCallback(() => {
    if (phaseRef.current !== "closing") return;
    phaseRef.current = "closed";
    setPhase("closed");
  }, []);

  useEffect(() => {
    if (open) {
      if (phaseRef.current !== "open") {
        phaseRef.current = "open";
        setPhase("open");
      }
      return;
    }
    if (phaseRef.current !== "open") return;
    if (reducedMotionRef.current || isDesktopViewport()) {
      phaseRef.current = "closed";
      setPhase("closed");
      return;
    }
    phaseRef.current = "closing";
    setPhase("closing");
  }, [open]);

  useEffect(() => {
    if (phase !== "closing") return;
    const timer = window.setTimeout(finishClose, EXIT_FALLBACK_MS);
    return () => window.clearTimeout(timer);
  }, [phase, finishClose]);

  const onPanelTransitionEnd = useCallback(
    (event: TransitionEvent<HTMLDivElement>) => {
      if (event.target === event.currentTarget && event.propertyName === "transform") {
        finishClose();
      }
    },
    [finishClose],
  );

  return {
    mounted: open || phase !== "closed",
    closing: phase === "closing",
    onPanelTransitionEnd,
  };
}
