/**
 * Playback speed for the display wall: the multiplier handed to the
 * Presentation/photo-wall pan. Persisted in localStorage so a dedicated
 * display appliance keeps the operator's chosen speed across reloads.
 */
export const SPEED_MIN = 0.25;
export const SPEED_MAX = 3;
export const SPEED_STEP = 0.25;
export const SPEED_DEFAULT = 1;
export const SPEED_STORAGE_KEY = "gallery.speed";

/** Clamp to [SPEED_MIN, SPEED_MAX] snapped to whole steps; non-finite → default. */
export function clampSpeed(value: number): number {
  if (!Number.isFinite(value)) return SPEED_DEFAULT;
  const stepped = Math.round(value / SPEED_STEP) * SPEED_STEP;
  return Math.min(SPEED_MAX, Math.max(SPEED_MIN, stepped));
}

/** Parse a persisted speed value; anything unusable falls back to the default. */
export function parseStoredSpeed(raw: string | null): number {
  if (!raw) return SPEED_DEFAULT;
  return clampSpeed(Number(raw));
}
