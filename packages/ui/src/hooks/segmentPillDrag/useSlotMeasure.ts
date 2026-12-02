import { useLayoutEffect, useState, type RefObject } from "react";
import type { SegmentPillSlot } from "./types";

function slotsEqual(current: SegmentPillSlot[] | null, next: SegmentPillSlot[]): boolean {
  return Boolean(
    current?.length === next.length &&
    current.every(
      (slot, index) =>
        slot.left === next[index].left &&
        slot.width === next[index].width &&
        slot.top === next[index].top &&
        slot.height === next[index].height,
    ),
  );
}

/** Measures `[data-index]` option boxes inside `trackRef` across resizes and horizontal scrolls. */
export function useSlotMeasure(
  trackRef: RefObject<HTMLDivElement | null>,
  deps: readonly unknown[],
): SegmentPillSlot[] | null {
  const [slots, setSlots] = useState<SegmentPillSlot[] | null>(null);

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
          left: rect.left - trackRect.left - track.clientLeft + track.scrollLeft,
          width: rect.width,
          top: rect.top - trackRect.top - track.clientTop + track.scrollTop,
          height: rect.height,
        };
      });
      setSlots((current) => (slotsEqual(current, nextSlots) ? current : nextSlots));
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
    // eslint-disable-next-line react-hooks/exhaustive-deps -- caller passes layout/value deps explicitly
  }, deps);

  return slots;
}
