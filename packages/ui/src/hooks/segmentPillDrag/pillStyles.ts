import type { CSSProperties } from "react";
import type { DeformState, GesturePhase } from "@ilovecode33/ui-types";
import type { SegmentPillSlot } from "./types";

export const SETTLE_MS = 220;

export function buildPillStyles({
  external,
  motionStyle,
  motionState,
  geometry,
  dragging,
  settling,
  settle,
  dragOffset,
  reduced,
}: {
  external: boolean;
  motionStyle: CSSProperties;
  motionState: DeformState;
  geometry: SegmentPillSlot;
  dragging: boolean;
  settling: boolean;
  settle: { from: number; run: boolean } | null;
  dragOffset: number | null;
  reduced: boolean;
}): { thumbStyle: CSSProperties; shiftStyle: CSSProperties } {
  const shift = dragging
    ? (dragOffset ?? 0) - (external ? 0 : motionState.dx || 0)
    : (settle?.from ?? 0);
  const thumbStyle: CSSProperties = {
    ...(external ? {} : motionStyle),
    left: geometry.left,
    width: geometry.width,
    transition:
      motionState.active || dragging || reduced || settling
        ? "none"
        : "left var(--dur) var(--ease), width var(--dur) var(--ease), transform var(--dur) var(--ease)",
  };
  const shiftStyle: CSSProperties = {
    transform: `translate3d(${shift}px, 0, 0)`,
    transition: settle?.run && !reduced ? "transform var(--spring-dur) var(--ease)" : "none",
  };
  return { thumbStyle, shiftStyle };
}

export function resolvePointerEndCoordinates({
  cancelled,
  clientX,
  clientY,
  baseLeft,
  dragOffset,
  geometry,
  track,
}: {
  cancelled: boolean;
  clientX: number;
  clientY: number;
  baseLeft: number;
  dragOffset: number | null;
  geometry: SegmentPillSlot;
  track: HTMLDivElement | null;
}): { x: number; y: number } {
  const trackRect = track?.getBoundingClientRect();
  return {
    x: cancelled
      ? baseLeft + (dragOffset ?? 0) + geometry.width / 2
      : clientX - (trackRect?.left ?? 0) + (track?.scrollLeft ?? 0),
    y: cancelled
      ? (geometry.top ?? 0) + (geometry.height ?? 0) / 2
      : clientY - (trackRect?.top ?? 0) + (track?.scrollTop ?? 0),
  };
}

export type { GesturePhase };
