import type { CSSProperties } from "react";
import { MOTION } from "@ilovecode33/ui-tokens";
import type { DeformOptions, DeformState } from "@ilovecode33/ui-types";

const num = (value: string) => Number.parseFloat(value);
export const DEFAULT_DEFORM_MAX = num(MOTION.deformShift);
const STRETCH = num(MOTION.deformStretch);
const SQUASH = num(MOTION.deformSquash);
/** Uniform press squash (0.96) before the pointer moves, matching the CSS :active scale on Switch/Checkbox/RadioGroup. */
const PRESS_SCALE = num(MOTION.deformScale);

export const clampPercent = (value: number) => Math.min(100, Math.max(0, value));

/** Create the resting deform state: inactive, with zero offsets and intensities. */
export function initialDeformState(): DeformState {
  return {
    active: false,
    dx: 0,
    dy: 0,
    rawX: 0,
    rawY: 0,
    intensityX: 0,
    intensityY: 0,
    progress: 0,
  };
}

/** Suppresses the synthetic click event fired after a drag pointerup. */
export function suppressNextClick(): void {
  const block = (clickEvent: MouseEvent) => {
    clickEvent.preventDefault();
    clickEvent.stopPropagation();
  };
  document.addEventListener("click", block, { capture: true, once: true });
  window.setTimeout(() => document.removeEventListener("click", block, { capture: true }), 0);
}

/** Builds transform, transition, touch-action, and glow CSS variables for a deform gesture. */
export function buildDeformStyle({
  state,
  size,
  glow,
  axis,
  touchAction,
}: {
  state: DeformState;
  size: { width: number; height: number };
  glow: { x: number; y: number };
  axis: NonNullable<DeformOptions["axis"]>;
  touchAction?: DeformOptions["touchAction"];
}): CSSProperties {
  const width = size.width || 1;
  const height = size.height || 1;
  // A pure press (active with no pointer deflection yet) squashes uniformly;
  // drag replaces this with the axis-aware stretch/squash below.
  const isPress = state.active && state.rawX === 0 && state.rawY === 0;
  const scaleX = isPress
    ? PRESS_SCALE
    : Math.max(0.5, 1 + (state.intensityX * STRETCH - state.intensityY * SQUASH) / width);
  const scaleY = isPress
    ? PRESS_SCALE
    : Math.max(0.5, 1 + (state.intensityY * STRETCH - state.intensityX * SQUASH) / height);

  const resolvedTouchAction =
    touchAction ?? (axis === "x" ? "pan-y" : axis === "y" ? "pan-x" : "none");
  const originX = state.dx > 0 ? "0%" : state.dx < 0 ? "100%" : "50%";
  const originY = state.dy > 0 ? "0%" : state.dy < 0 ? "100%" : "50%";

  const motionStyle: CSSProperties = state.active
    ? {
        transform: `translate3d(${state.dx}px, ${state.dy}px, 0) scale(${scaleX}, ${scaleY})`,
        transformOrigin: `${originX} ${originY}`,
        transition: "none",
        willChange: "transform",
      }
    : {
        transformOrigin: "50% 50%",
        transition:
          "transform var(--spring-dur) var(--spring-ease), box-shadow var(--glow-dur) var(--glow-ease)",
      };

  return {
    ...motionStyle,
    touchAction: resolvedTouchAction,
    "--glow-x": `${glow.x}%`,
    "--glow-y": `${glow.y}%`,
  } as CSSProperties;
}
