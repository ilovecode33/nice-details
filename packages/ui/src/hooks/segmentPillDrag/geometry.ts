import type { SegmentPillFeel, SegmentPillSlot } from "./types";

const SLOT_RADIUS = 36;
const DEAD_ZONE_PX = 6;
const BREAKAWAY_PX = 36;
const MAGNET_STRENGTH = 0.25;

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));
export const clampPercent = (value: number) => clamp(value, 0, 100);

/** Converts client coordinates into clamped 0–100 percentages inside `element`. */
export function relativeTo(element: HTMLElement | null, x: number, y: number) {
  if (!element) return { x: 50, y: 50 };
  const rect = element.getBoundingClientRect();
  return {
    x: clampPercent(((x - rect.left) / (rect.width || 1)) * 100),
    y: clampPercent(((y - rect.top) / (rect.height || 1)) * 100),
  };
}

/**
 * Maps a raw pointer delta to a weighted pill offset (pure; all geometry is
 * passed in), hard-clamping at endpoints so release never rebounds.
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
  if (distance >= radius) return raw;

  const target = nearest.left - baseLeft;
  const delta = raw - target;
  const breakaway = clamp((Math.abs(delta) - deadZone) / breakawayBand, 0, 1);
  const magnet = 1 - magnetStrength * (1 - distance / radius);
  return target + delta * breakaway * magnet;
}

/** Returns the index of the nearest enabled slot to a track-space coordinate. */
export function nearestSlot(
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
