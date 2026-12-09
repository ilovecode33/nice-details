import { useCallback, useEffect, useRef, useState, type AnimationEvent } from "react";
import { usePrefersReducedMotion } from "../usePrefersReducedMotion";

const EXIT_FALLBACK_MS = 260;

export type MenuPhase = "open" | "leaving" | "closed";

/**
 * Keeps a portalled dropdown menu mounted briefly in `"leaving"` so its exit
 * animation can finish after `open` flips `false`. Unmounts immediately when
 * `prefers-reduced-motion` is enabled or on fallback timeout if `animationend`
 * does not fire.
 */
export function useMenuExitPhase(open: boolean) {
  const reducedMotion = usePrefersReducedMotion();
  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;

  const [phase, setPhase] = useState<MenuPhase>(open ? "open" : "closed");
  const phaseRef = useRef<MenuPhase>(phase);
  phaseRef.current = phase;

  const finishExit = useCallback(() => {
    if (phaseRef.current !== "leaving") return;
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
    if (reducedMotionRef.current) {
      phaseRef.current = "closed";
      setPhase("closed");
      return;
    }
    phaseRef.current = "leaving";
    setPhase("leaving");
  }, [open]);

  useEffect(() => {
    if (phase !== "leaving") return;
    const timer = window.setTimeout(finishExit, EXIT_FALLBACK_MS);
    return () => window.clearTimeout(timer);
  }, [phase, finishExit]);

  const onMenuAnimationEnd = useCallback(
    (event: AnimationEvent<HTMLDivElement>) => {
      if (event.target === event.currentTarget && phaseRef.current === "leaving") {
        finishExit();
      }
    },
    [finishExit],
  );

  return {
    mounted: open || phase !== "closed",
    phase: open ? "open" : phase,
    onMenuAnimationEnd,
  };
}
