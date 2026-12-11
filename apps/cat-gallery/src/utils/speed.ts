/**
 * Playback speed bounds for the display wall: the multiplier handed to
 * the Presentation/photo-wall pan. The value itself is a server-side
 * gallery setting (set from the admin page, delivered with the
 * manifest); these helpers only clamp/validate it on the client.
 */
export const SPEED_MIN = 0.25;
export const SPEED_MAX = 3;
export const SPEED_STEP = 0.25;
export const SPEED_DEFAULT = 1;

/** Clamp to [SPEED_MIN, SPEED_MAX] snapped to whole steps; non-finite → default. */
export function clampSpeed(value: number): number {
  if (!Number.isFinite(value)) return SPEED_DEFAULT;
  const stepped = Math.round(value / SPEED_STEP) * SPEED_STEP;
  return Math.min(SPEED_MAX, Math.max(SPEED_MIN, stepped));
}
