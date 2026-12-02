import type { GesturePhase } from "@ilovecode33/ui-types";
import type { RefObject } from "react";

/** Prevents vertical touch scrolling while a deform gesture is armed or actively dragging. */
export function attachTouchScrollGuard(
  node: HTMLElement | null,
  pointerType: string,
  phaseRef: RefObject<{ phase: GesturePhase }>,
): (() => void) | null {
  if (!node || pointerType !== "touch") return null;
  const preventScroll = (touchEvent: TouchEvent) => {
    const phase = phaseRef.current.phase;
    if (phase === "armed" || phase === "dragging") touchEvent.preventDefault();
  };
  node.addEventListener("touchmove", preventScroll, { passive: false });
  return () => node.removeEventListener("touchmove", preventScroll);
}

/** Best-effort pointer capture wrapper ignoring synthetic/unsupported pointer errors. */
export function tryCapturePointer(
  node: HTMLElement | null,
  pointerId: number | null,
): number | null {
  if (!node || pointerId === null) return null;
  try {
    node.setPointerCapture?.(pointerId);
    return pointerId;
  } catch {
    return null;
  }
}

/** Best-effort pointer capture release wrapper. */
export function releaseCapturedPointer(node: HTMLElement | null, pointerId: number | null): void {
  if (!node || pointerId === null) return;
  try {
    node.releasePointerCapture?.(pointerId);
  } catch {
    /* already released */
  }
}
