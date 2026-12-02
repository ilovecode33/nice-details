import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { useDeform } from "../deform";
import { usePrefersReducedMotion } from "../usePrefersReducedMotion";
import { clamp, nearestSlot, relativeTo, weightedOffset } from "./geometry";
import type { UseSegmentPillDragOptions } from "./types";
import { useSlotMeasure } from "./useSlotMeasure";

const SETTLE_MS = 220;

/** Shared pointer-drag engine for a sliding pill over equal- or mixed-width options. */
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
  const drag = useRef<{ startX: number; baseLeft: number; atEdge: boolean } | null>(null);
  const slots = useSlotMeasure(trackRef, [layoutKey, value, values.length]);
  const [dragOffset, setDragOffset] = useState<number | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [pending, setPending] = useState<{ fromValue: T; index: number } | null>(null);
  const [settle, setSettle] = useState<{ from: number; run: boolean } | null>(null);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [glow, setGlow] = useState({ x: 50, y: 50, held: false });
  const reduced = usePrefersReducedMotion();
  const external = gestureOwner === "external";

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

  const pressedIndex = (event: ReactPointerEvent<HTMLElement>) => {
    const hit = (event.target as HTMLElement).closest<HTMLElement>("[data-index]");
    return hit ? Number(hit.dataset.index) : -1;
  };

  const cancelSettle = () => {
    if (settleTimer.current !== null) {
      clearTimeout(settleTimer.current);
      settleTimer.current = null;
    }
    setSettle(null);
    setPending(null);
  };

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

  const slotAt = (clientX: number): number => {
    const track = trackRef.current;
    if (!track || !slots?.length) return -1;
    const rect = track.getBoundingClientRect();
    const x = clientX - rect.left - track.clientLeft + track.scrollLeft;
    return nearestSlot(x, undefined, slots, isDisabled) ?? -1;
  };

  const startDrag = (clientX: number, clientY: number, index?: number) => {
    cancelSettle();
    if (!deform) return;
    const target = index ?? slotAt(clientX);
    if (target < 0 || isDisabled?.(target)) return;
    if (target !== effectiveIndex) setPending({ fromValue: value, index: target });
    setDragIndex(target);
    setGlow(() => ({ ...relativeTo(shiftRef.current, clientX, clientY), held: true }));
    setDragOffset(0);
    drag.current = {
      startX: clientX,
      baseLeft: slots?.[target]?.left ?? geometry.left,
      atEdge: false,
    };
  };

  const moveDrag = (clientX: number, clientY: number) => {
    if (!drag.current || !slots?.length) return;
    const minLeft = slots[0].left;
    const maxLeft = slots[slots.length - 1].left;
    const raw = clientX - drag.current.startX;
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
    const nextShift = nextOffset - (external ? 0 : motion.state.dx || 0);
    const position = relativeTo(thumbRef.current, clientX - nextShift, clientY);
    setGlow((current) => ({ ...current, ...position }));
  };

  const endDrag = (
    clientX: number,
    clientY: number,
    { cancelled, pointerType }: { cancelled: boolean; pointerType: string },
  ) => {
    if (!drag.current) return;
    const { baseLeft } = drag.current;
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
    if (!cancelled) {
      setHoveredIndex(pointerType === "touch" ? null : nearest);
    }
    drag.current = null;
    setDragIndex(null);
    setDragOffset(null);
    setGlow((current) => ({ ...current, held: false }));
    cancelSettle();
    if (selectionChanged) setPending({ fromValue: value, index: nearest });

    const targetSlot = slots?.[selectionChanged ? nearest : activeIndex];
    const targetLeft = targetSlot?.left ?? geometry.left;
    const from = reduced ? 0 : baseLeft + (dragOffset ?? 0) - targetLeft;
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

  const dragging = dragOffset !== null;
  const settling = settle !== null;
  const shift = dragging
    ? (dragOffset ?? 0) - (external ? 0 : motion.state.dx || 0)
    : (settle?.from ?? 0);
  const thumbStyle = {
    ...(external ? {} : motion.style),
    left: geometry.left,
    width: geometry.width,
    transition:
      motion.state.active || dragging || reduced || settling
        ? "none"
        : "left var(--dur) var(--ease), width var(--dur) var(--ease), transform var(--dur) var(--ease)",
  } as CSSProperties;
  const shiftStyle = {
    transform: `translate3d(${shift}px, 0, 0)`,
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
    gesture: { start: startDrag, move: moveDrag, end: endDrag },
  };
}
