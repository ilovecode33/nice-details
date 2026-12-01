import { z } from "zod";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { useDeform } from "./useDeform";
import { usePrefersReducedMotion } from "./usePrefersReducedMotion";

/** Clamps a value to a closed range. */
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const clampPercent = (value: number) => clamp(value, 0, 100);

// Drag feel constants. `SLOT_RADIUS` is the px band around a slot centre where
// the breakaway curve applies; `DEAD_ZONE_PX` is how far the pointer may move
// while the seated pill stays completely still; `BREAKAWAY_PX` is the band over
// which follow ramps from 0 to 1 after that dead zone; `MAGNET_STRENGTH` adds a
// light pull when entering the next slot. The ends are hard-clamped rather than
// rubber-banded: no excess is stored past the first/last slot, so releasing at
// an end has nothing to spring back from and cannot rebound.
const SLOT_RADIUS = 36;
const DEAD_ZONE_PX = 6;
const BREAKAWAY_PX = 36;
const MAGNET_STRENGTH = 0.25;
// Length of the post-release settle window; matches `--spring-dur` (0.22s).
// The curve is always `--ease` (no overshoot), never the spring easing.
const SETTLE_MS = 220;
export const SegmentPillSlotSchema = z.object({
  left: z.number(),
  width: z.number(),
  top: z.number().optional(),
  height: z.number().optional(),
});
export type SegmentPillSlot = z.infer<typeof SegmentPillSlotSchema>;

/**
 * Tunable drag-feel constants. Defaults match a ~100px segmented slot; pass
 * smaller values for compact pill groups (e.g. icon-only controls) so the
 * snap/magnet zone does not swallow the whole slot.
 */
export const SegmentPillFeelSchema = z.object({
  /** px band around a slot centre where the breakaway/magnet curve applies. */
  slotRadius: z.number().optional(),
  /** px the pointer may move before the seated pill starts following. */
  deadZone: z.number().optional(),
  /** px band over which follow ramps from 0 to 1 after the dead zone. */
  breakaway: z.number().optional(),
  /** 0–1 extra weight near a slot centre (1 = none at the radius edge). */
  magnetStrength: z.number().optional(),
});
export type SegmentPillFeel = z.infer<typeof SegmentPillFeelSchema>;

/**
 * Maps a raw pointer delta to a weighted pill offset (pure; all geometry is
 * passed in). The raw delta is hard-clamped to the first/last slot offsets —
 * no rubber band at the ends — so the pill never holds excess that could
 * animate back as a rebound on release. Inside the slot radius under the pointer
 * the pill uses a dead-zone breakaway: it does not move at all for the first
 * `deadZone` px, then follow ramps from 0 to 1 over another `breakaway` band
 * before it tracks the pointer 1:1. Between slots (`distance >= radius`) the
 * pill tracks the pointer smoothly at 1:1, and a light magnet adds weight
 * again when entering the next slot.
 */
export function weightedOffset(
  raw: number,
  pointerX: number,
  baseLeft: number,
  slots: ReadonlyArray<SegmentPillSlot>,
  feel: SegmentPillFeel = {},
): number {
  const slotRadius = Math.max(1, feel.slotRadius ?? SLOT_RADIUS);
  const deadZone = Math.max(0, feel.deadZone ?? DEAD_ZONE_PX);
  const breakawayBand = Math.max(1, feel.breakaway ?? BREAKAWAY_PX);
  const magnetStrength = Math.min(1, Math.max(0, feel.magnetStrength ?? MAGNET_STRENGTH));
  const first = slots[0].left - baseLeft;
  const last = slots[slots.length - 1].left - baseLeft;
  // Hard-clamp at the ends. With no stored excess past the endpoints the pill
  // stays seated there, and a release at an end has nothing to settle back from.
  if (raw <= first) return first;
  if (raw >= last) return last;

  let nearest = slots[0];
  let distance = Infinity;
  for (const slot of slots) {
    const delta = Math.abs(slot.left + slot.width / 2 - pointerX);
    if (delta < distance) {
      distance = delta;
      nearest = slot;
    }
  }
  const spacing =
    slots.length > 1
      ? Math.min(...slots.slice(1).map((slot, index) => slot.left - slots[index].left))
      : Infinity;
  const radius = Math.min(slotRadius, spacing / 2);
  // Smooth 1:1 tracking once the pointer has left the slot.
  if (distance >= radius) return raw;
  const target = nearest.left - baseLeft;
  const delta = raw - target;
  // Dead-zone breakaway: zero follow until the pointer clears the dead zone,
  // then a linear ramp to 1:1 over the remaining band. A light magnet (1 at
  // the radius edge, so the hand-off stays smooth) gives a little extra weight
  // as it enters the next slot.
  const breakaway = clamp((Math.abs(delta) - deadZone) / breakawayBand, 0, 1);
  const magnet = 1 - magnetStrength * (1 - distance / radius);
  const follow = breakaway * magnet;
  return target + delta * follow;
}

function nearestSlot(
  centerX: number,
  centerY: number | undefined,
  slots: ReadonlyArray<SegmentPillSlot>,
  isDisabled?: (index: number) => boolean,
): number | null {
  const firstTop = slots[0]?.top ?? 0;
  const multiRow = slots.some((slot) => Math.abs((slot.top ?? firstTop) - firstTop) > 4);
  let nearest: number | null = null;
  let distance = Infinity;
  slots.forEach((slot, index) => {
    if (isDisabled?.(index)) return;
    const dx = slot.left + slot.width / 2 - centerX;
    const dy =
      multiRow && centerY !== undefined && slot.top !== undefined && slot.height !== undefined
        ? slot.top + slot.height / 2 - centerY
        : 0;
    const delta = Math.hypot(dx, dy);
    if (delta < distance) {
      distance = delta;
      nearest = index;
    }
  });
  return nearest;
}

export interface UseSegmentPillDragOptions<T extends string> {
  /** Option values in render order. Keep this reference or at least its length stable. */
  values: readonly T[];
  /** Currently selected value; drives the settled seat. */
  value: T;
  /** Re-measures slot geometry when the track switches between layouts. */
  layoutKey?: unknown;
  /** Called once on release when the pointer's nearest slot differs. */
  onChange: (value: T) => void;
  /** Marks an index as non-draggable/non-selectable. */
  isDisabled?: (index: number) => boolean;
  /** Disables the elastic deform feedback (still allows selection). */
  deform?: boolean;
  /**
   * Who owns the pointer gesture. `internal` (default) attaches the handlers
   * returned by the hook and lets pressing another slot act as a click. `external`
   * leaves the handlers to a surface that already tracks the gesture (e.g. a
   * `FloatingBar`) and exposes `gesture.start/move/end` so that surface can also
   * drive the pill from any press on it.
   */
  gestureOwner?: "internal" | "external";
  /** Overrides the drag-feel constants (snap radius, dead zone, breakaway, magnet). */
  feel?: SegmentPillFeel;
}

/**
 * Shared pointer-drag engine for a sliding "pill" over a row of equal-or-mixed
 * width options. It measures each `[data-index]` item inside `trackRef`, tracks
 * the weighted drag offset on a dedicated inner shift layer, re-bases the
 * post-release settle against the new seat (so releasing at a boundary never
 * jumps or rebounds), and composes with `useDeform` for stretch/glow feedback.
 *
 * Render the returned refs/styles on three nested elements:
 * `trackRef` → outer scroll/layout row, `thumbRef` → absolutely positioned
 * seat, `shiftRef` → the visible pill carrying the drag offset.
 */
export function useSegmentPillDrag<T extends string>({
  values,
  value,
  layoutKey,
  onChange,
  isDisabled,
  deform = true,
  gestureOwner = "internal",
  feel,
}: UseSegmentPillDragOptions<T>) {
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const shiftRef = useRef<HTMLDivElement>(null);
  // `atEdge` records whether the latest move ran past an end slot and was
  // clamped, so release can skip the settle when the pill is already seated.
  const drag = useRef<{ startX: number; baseLeft: number; atEdge: boolean } | null>(null);
  // Render the pill only once measured, so it mounts at its final size
  // instead of transitioning in from zero on first paint.
  const [slots, setSlots] = useState<SegmentPillSlot[] | null>(null);
  const [dragOffset, setDragOffset] = useState<number | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  // Optimistic target held while a host (e.g. React Router's startTransition)
  // commits the new `value`, preventing a 1-frame snap back to the old seat.
  const [pending, setPending] = useState<{ fromValue: T; index: number } | null>(null);
  // Post-release settle. `from` is the inner offset re-based against the new
  // seat so the pill stays exactly where the pointer left it; `run` starts the
  // transition one layout pass later, after that start value has been flushed.
  const [settle, setSettle] = useState<{ from: number; run: boolean } | null>(null);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Track which slot the pointer is over, not a boolean: after a click changes
  // the active slot, the indicator is still over the same spot and the pill
  // should light immediately without waiting for another pointer event.
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [glow, setGlow] = useState({ x: 50, y: 50, held: false });
  const reduced = usePrefersReducedMotion();
  const external = gestureOwner === "external";
  // An external owner already runs `useDeform` on its surface; a second capture
  // here would fight it, so the pill keeps only its own seat/shift styling.
  const motion = useDeform({
    enabled: deform && !external,
    axis: "x",
    touchAction: "pan-y",
  });
  const activeIndex = Math.max(0, values.indexOf(value));
  const pendingActive =
    pending !== null && pending.fromValue === value && pending.index < values.length;
  const effectiveIndex = pendingActive ? pending.index : activeIndex;
  const highlightedIndex = dragIndex ?? effectiveIndex;
  const geometry = slots?.[effectiveIndex] ?? { left: 0, width: 0, top: 0, height: 0 };

  // Measure every slot, not just the active one: the pill needs the other
  // positions to snap on release, and options can have different widths.
  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const measure = () => {
      const buttons = [...track.querySelectorAll<HTMLElement>("[data-index]")];
      if (!buttons.length) return;
      const trackRect = track.getBoundingClientRect();
      const nextSlots = buttons.map((button) => {
        const rect = button.getBoundingClientRect();
        return {
          // The thumb is positioned in the track's scrollable content box.
          // Convert viewport coordinates back to that box so scrolling the
          // track does not leave the pill behind.
          left: rect.left - trackRect.left - track.clientLeft + track.scrollLeft,
          width: rect.width,
          top: rect.top - trackRect.top - track.clientTop + track.scrollTop,
          height: rect.height,
        };
      });
      setSlots((current) => {
        if (
          current?.length === nextSlots.length &&
          current.every(
            (slot, index) =>
              slot.left === nextSlots[index].left &&
              slot.width === nextSlots[index].width &&
              slot.top === nextSlots[index].top &&
              slot.height === nextSlots[index].height,
          )
        ) {
          return current;
        }
        return nextSlots;
      });
    };
    measure();
    track.addEventListener("scroll", measure, { passive: true });
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(track);
    track
      .querySelectorAll<HTMLElement>("[data-index]")
      .forEach((button) => observer?.observe(button));
    return () => {
      observer?.disconnect();
      track.removeEventListener("scroll", measure);
    };
  }, [layoutKey, value, values.length]);

  const pressedIndex = (event: ReactPointerEvent<HTMLElement>) => {
    const hit = (event.target as HTMLElement).closest<HTMLElement>("[data-index]");
    return hit ? Number(hit.dataset.index) : -1;
  };

  /** Converts client coordinates into clamped 0-100 percentages inside `element`. */
  const relativeTo = (element: HTMLElement | null, x: number, y: number) => {
    if (!element) return { x: 50, y: 50 };
    const rect = element.getBoundingClientRect();
    return {
      x: clampPercent(((x - rect.left) / (rect.width || 1)) * 100),
      y: clampPercent(((y - rect.top) / (rect.height || 1)) * 100),
    };
  };

  const spark = (position = { x: 50, y: 50 }, held = true) =>
    setGlow((current) => ({ ...position, held }));

  /** Cancels a pending settle window so a new interaction starts from rest. */
  const cancelSettle = () => {
    if (settleTimer.current !== null) {
      clearTimeout(settleTimer.current);
      settleTimer.current = null;
    }
    setSettle(null);
    setPending(null);
  };

  // The settle start value is committed with `transition: none`; force a style
  // flush, then flip to the spring transition and the 0 target. This lets the
  // browser interpolate instead of snapping when both land together.
  useLayoutEffect(() => {
    if (!settle || settle.run) return;
    void shiftRef.current?.getBoundingClientRect();
    setSettle({ from: 0, run: true });
  }, [settle]);

  useEffect(() => {
    if (pending !== null && pending.fromValue !== value) setPending(null);
  }, [pending, value]);

  useEffect(
    () => () => {
      if (settleTimer.current !== null) clearTimeout(settleTimer.current);
      drag.current = null;
    },
    [],
  );

  /** Nearest enabled slot under a client x coordinate, or -1. */
  const slotAt = (clientX: number): number => {
    const track = trackRef.current;
    if (!track || !slots?.length) return -1;
    const rect = track.getBoundingClientRect();
    const x = clientX - rect.left - track.clientLeft + track.scrollLeft;
    return nearestSlot(x, undefined, slots, isDisabled) ?? -1;
  };

  /**
   * Starts a drag from the slot under the press, so a press anywhere on the
   * track grabs the pill at the finger before it slides. `index` overrides the
   * hit test when the caller already resolved the target (internal handlers).
   */
  const startDrag = (clientX: number, clientY: number, index?: number) => {
    cancelSettle();
    if (!deform) return;
    const target = index ?? slotAt(clientX);
    if (target < 0 || isDisabled?.(target)) return;
    if (target !== effectiveIndex) setPending({ fromValue: value, index: target });
    setDragIndex(target);
    spark(relativeTo(shiftRef.current, clientX, clientY), true);
    setDragOffset(0);
    drag.current = {
      startX: clientX,
      baseLeft: slots?.[target]?.left ?? geometry.left,
      atEdge: false,
    };
  };

  /** Moves the pill with the pointer, weighted by the drag feel. */
  const moveDrag = (clientX: number, clientY: number) => {
    if (!drag.current || !slots?.length) return;
    const minLeft = slots[0].left;
    const maxLeft = slots[slots.length - 1].left;
    const raw = clientX - drag.current.startX;
    // Mirror the hard clamp at the ends: remember when the pointer ran past a
    // slot edge so release knows there is no excess to settle back from.
    drag.current.atEdge =
      raw <= minLeft - drag.current.baseLeft || raw >= maxLeft - drag.current.baseLeft;
    const nextOffset = reduced
      ? clamp(raw, minLeft - drag.current.baseLeft, maxLeft - drag.current.baseLeft)
      : weightedOffset(
          raw,
          clientX -
            (trackRef.current?.getBoundingClientRect().left ?? 0) +
            (trackRef.current?.scrollLeft ?? 0),
          drag.current.baseLeft,
          slots,
          feel,
        );
    setDragOffset(nextOffset);
    const pillCenter = drag.current.baseLeft + nextOffset + geometry.width / 2;
    const pillCenterY = (geometry.top ?? 0) + (geometry.height ?? 0) / 2;
    const nextTarget = nearestSlot(pillCenter, pillCenterY, slots, isDisabled);
    if (nextTarget !== null) setDragIndex(nextTarget);
    // The spot lives on the inner shift layer, which will move by `nextShift`
    // on the upcoming render. Measure against the stable outer thumb and
    // subtract that pending shift first; measuring the inner rect now would
    // use its old position and paint the glow ahead of the finger.
    const nextShift = nextOffset - (external ? 0 : motion.state.dx || 0);
    const position = relativeTo(thumbRef.current, clientX - nextShift, clientY);
    setGlow((current) => ({ ...current, ...position }));
  };

  /** Commits the slot under the released pointer and settles without rebound. */
  const endDrag = (
    clientX: number,
    clientY: number,
    { cancelled, pointerType }: { cancelled: boolean; pointerType: string },
  ) => {
    if (!drag.current) return;
    const { baseLeft } = drag.current;
    // Snap to the slot under the released pointer, not the pill's centre —
    // that is where the user's finger actually is.
    const track = trackRef.current;
    const trackRect = track?.getBoundingClientRect();
    const pointerX = cancelled
      ? baseLeft + (dragOffset ?? 0) + geometry.width / 2
      : clientX - (trackRect?.left ?? 0) + (track?.scrollLeft ?? 0);
    const pointerY = cancelled
      ? (geometry.top ?? 0) + (geometry.height ?? 0) / 2
      : clientY - (trackRect?.top ?? 0) + (track?.scrollTop ?? 0);
    const nearest = (slots ? nearestSlot(pointerX, pointerY, slots) : null) ?? 0;
    let selectionChanged = false;
    if (!isDisabled?.(nearest) && values[nearest] !== value) {
      onChange(values[nearest]);
      selectionChanged = true;
    }
    // The pill snapped under the pointer; keep it highlighted on release for
    // fine pointers, and clear hover on touch so no sticky glow remains.
    if (!cancelled) {
      setHoveredIndex(pointerType === "touch" ? null : nearest);
    }
    drag.current = null;
    setDragIndex(null);
    setDragOffset(null);
    setGlow((current) => ({ ...current, held: false }));
    cancelSettle();
    if (selectionChanged) setPending({ fromValue: value, index: nearest });
    // Re-base the settle start against the new seat. The outer `left` snaps to
    // the target slot in the same paint, so without this the stale drag offset
    // would be added on top and the pill would jump away and slide back — the
    // rebound seen at the last slot. `baseLeft + dragOffset` is the pill's
    // current visual left; subtracting the target keeps it exactly in place.
    //
    // This also covers the cases that look like "nothing to settle": a press
    // anywhere on the bar seats the pill on the *pressed* slot, so releasing
    // without changing the selection still moves the seat back to the active
    // slot. Skipping the re-base there animates that seat change and the pill
    // flashes across the bar instead of staying under the finger.
    // The released seat is the newly selected slot, or the active slot when the
    // selection did not change. Using the pending geometry here would keep the
    // pressed slot as the target and launch the pill across the bar.
    const targetSlot = slots?.[selectionChanged ? nearest : activeIndex];
    const targetLeft = targetSlot?.left ?? geometry.left;
    const from = reduced ? 0 : baseLeft + (dragOffset ?? 0) - targetLeft;
    // Nothing was displaced and the seat stayed put (a tap, or an end-clamped
    // drag that kept the selection): skip the settle so the pill draws no
    // settling state. A press that re-seated the pill on another slot still
    // needs the instant seat swap above, so it always settles — that is what
    // keeps the pill under the finger instead of sliding across the bar.
    const seatMoved = !reduced && Math.abs(baseLeft - targetLeft) >= 0.5;
    if (!seatMoved && Math.abs(from) < 0.5) {
      if (selectionChanged) {
        settleTimer.current = setTimeout(() => {
          settleTimer.current = null;
          setPending(null);
        }, SETTLE_MS);
      }
      return;
    }
    // The inner shift animates from `from` to 0 with `--ease` (no overshoot).
    // A new interaction cancels the timer.
    setSettle({ from, run: false });
    settleTimer.current = setTimeout(() => {
      settleTimer.current = null;
      setSettle(null);
      setPending(null);
    }, SETTLE_MS);
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    cancelSettle();
    if (!deform) return;
    // The whole surface deforms from any press on it, exactly like a
    // `Deformable` element. An external owner drives the pill from that same
    // gesture, so pressing anywhere on the track positions the pill under the
    // finger. Internal owners (segmented controls) keep the stricter rule: only
    // the selected pill drags, and pressing another slot is just a click.
    motion.handlers.onPointerDown(event);
    const index = pressedIndex(event);
    if (external || index === effectiveIndex) {
      startDrag(event.clientX, event.clientY, index);
    }
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!deform) return;
    motion.handlers.onPointerMove(event);
    moveDrag(event.clientX, event.clientY);
  };

  const onEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!deform) return;
    motion.handlers.onPointerUp(event);
    endDrag(event.clientX, event.clientY, {
      cancelled: event.type === "pointercancel",
      pointerType: event.pointerType,
    });
  };

  // External owners (e.g. the dock's `FloatingBar`) call these from their own
  // gesture snapshots; the handlers above are unused in that mode.
  const gesture = { start: startDrag, move: moveDrag, end: endDrag };

  const dragging = dragOffset !== null;
  const settling = settle !== null;
  // The deform translate (bar or pill) is cancelled on the inner layer; during a
  // settle it starts from the re-based `from` and animates to 0.
  const shift = dragging
    ? (dragOffset ?? 0) - (external ? 0 : motion.state.dx || 0)
    : (settle?.from ?? 0);
  const thumbStyle = {
    ...(external ? {} : motion.style),
    left: geometry.left,
    width: geometry.width,
    // The outer seat only animates when idle. During a drag and during settle it
    // snaps to the slot, so the inner layer owns the whole visual movement and
    // the two never double-animate into an overshoot.
    // No seat animation while the gesture owns the pill: an external owner grabs
    // it at the press, so it must land under the finger immediately.
    transition:
      motion.state.active || dragging || reduced || settling
        ? "none"
        : `left var(--dur) var(--ease), width var(--dur) var(--ease), transform var(--dur) var(--ease)`,
  } as CSSProperties;
  const shiftStyle = {
    transform: `translate3d(${shift}px, 0, 0)`,
    // The transition exists only on the second settle pass (`run`). The first
    // pass paints the re-based start with `transition: none`, then the layout
    // effect flips this on so the browser interpolates instead of snapping.
    transition: settle?.run && !reduced ? "transform var(--spring-dur) var(--ease)" : "none",
  } as CSSProperties;

  return {
    trackRef,
    thumbRef,
    shiftRef,
    slots,
    geometry,
    activeIndex: effectiveIndex,
    highlightedIndex,
    dragging,
    settling,
    hoveredIndex,
    setHoveredIndex,
    glow,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: onEnd,
      onPointerCancel: onEnd,
    },
    thumbStyle,
    shiftStyle,
    pulse: motion.pulse,
    gesture,
  };
}
