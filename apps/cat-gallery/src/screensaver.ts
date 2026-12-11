/**
 * Screensaver layout descriptors and the non-wall slot tables.
 *
 * These are DOM/CSS reconstructions of the styles Apple offers in Photos →
 * Screen Saver → Style. Everything runs on the GPU with transforms/opacity, so
 * there is no canvas, WebGL or CORS dependency.
 *
 * The Photo Wall (procedural frames, geometry solver and its CSS) now lives in
 * `@ilovecode33/photo-wall`; only the screensaver id and label remain here.
 */

export type ScreensaverId =
  | "floating"
  | "flipup"
  | "reflections"
  | "origami"
  | "tiles"
  | "panels"
  | "mobile"
  | "holiday"
  | "wall"
  | "vintage"
  | "kenburns"
  | "classic";

export interface ScreensaverStyle {
  id: ScreensaverId;
  label: string;
  hint: string;
}

export const SCREENSAVER_STYLES: ScreensaverStyle[] = [
  { id: "floating", label: "Floating", hint: "Borderless photos adrift in black" },
  { id: "flipup", label: "Flip-up", hint: "Photos flip up from a stack" },
  {
    id: "reflections",
    label: "Reflections",
    hint: "A photo grid above a glossy reflection",
  },
  {
    id: "origami",
    label: "Origami",
    hint: "Folded facets of several photos",
  },
  {
    id: "tiles",
    label: "Shifting Tiles",
    hint: "A mosaic of different photos",
  },
  {
    id: "panels",
    label: "Sliding Panels",
    hint: "A 2×2 wall of sliding photographs",
  },
  {
    id: "mobile",
    label: "Photo Mobile",
    hint: "Prints hanging from a swaying mobile",
  },
  {
    id: "holiday",
    label: "Holiday Mobile",
    hint: "Warm hanging prints and twinkling lights",
  },
  {
    id: "wall",
    label: "Photo Wall",
    hint: "Framed prints on a wall, slowly panning",
  },
  {
    id: "vintage",
    label: "Vintage Prints",
    hint: "A large print over blurred black-and-white copies",
  },
  {
    id: "kenburns",
    label: "Ken Burns",
    hint: "Slow cinematic pan and zoom",
  },
  {
    id: "classic",
    label: "Classic",
    hint: "Simple fullscreen crossfade",
  },
];

export function isScreensaverId(value: string | null): value is ScreensaverId {
  return SCREENSAVER_STYLES.some((style) => style.id === value);
}

export function cycleScreensaver(id: ScreensaverId, delta = 1): ScreensaverId {
  const index = SCREENSAVER_STYLES.findIndex((style) => style.id === id);
  const count = SCREENSAVER_STYLES.length;
  return SCREENSAVER_STYLES[(index + delta + count) % count].id;
}

/** Repeats the collection so sparse galleries still fill a layout. */
export function wrapImages<T>(items: T[], offset: number, count: number): T[] {
  if (!items.length) return [];
  return Array.from({ length: count }, (_, index) => items[(offset + index) % items.length]);
}

/** Distinct photo ids in sorted order — the identity of a photo set. */
export function photoIdSetKey(photos: readonly { id: string }[]): string {
  return [...new Set(photos.map((photo) => photo.id))].sort().join("\n");
}

/**
 * Whether a persisted photo-wall strip still represents the current gallery.
 * A strip is built by wrapping the gallery pool, so its distinct ids must
 * equal the current images' distinct ids. A mismatch means photos were
 * uploaded or purged since the strip was saved — the strip must be rebuilt
 * instead of shadowing the new manifest for the whole session (previously a
 * strip saved when the gallery had one photo kept that photo on screen
 * forever). An empty current list (manifest still loading / failed) keeps
 * the last good strip rather than blanking the wall.
 */
export function wallStripMatchesImages(
  strip: { photos: readonly { id: string }[] } | null,
  images: readonly { id: string }[],
): boolean {
  if (!strip) return false;
  if (images.length === 0) return true;
  return photoIdSetKey(strip.photos) === photoIdSetKey(images);
}

export interface LayoutSlot {
  x: number;
  y: number;
  w: number;
  rot: number;
  dur: number;
  delay: number;
  ratio: number;
  ry?: number;
  rx?: number;
  scale?: number;
  blur?: number;
  opacity?: number;
}

/**
 * Floating: borderless photos at different depths, tilted into the screen.
 * Positions are percentages of the viewport; widths are vw.
 */
export const FLOAT_SLOTS: LayoutSlot[] = [
  { x: 4, y: 9, w: 21, rot: -7, ry: 14, rx: -4, dur: 28, delay: -3, ratio: 1.35, scale: 0.95 },
  {
    x: 33,
    y: 3,
    w: 17,
    rot: 5,
    ry: -12,
    rx: 3,
    dur: 24,
    delay: -9,
    ratio: 0.8,
    scale: 0.9,
    opacity: 0.8,
    blur: 1.2,
  },
  { x: 57, y: 12, w: 25, rot: 3, ry: 9, rx: -2, dur: 30, delay: -6, ratio: 1.5, scale: 1 },
  {
    x: 82,
    y: 5,
    w: 13,
    rot: -4,
    ry: -15,
    rx: 4,
    dur: 22,
    delay: -12,
    ratio: 0.85,
    scale: 0.85,
    opacity: 0.7,
    blur: 1.6,
  },
  {
    x: 9,
    y: 56,
    w: 16,
    rot: 6,
    ry: 10,
    rx: -3,
    dur: 26,
    delay: -2,
    ratio: 0.8,
    scale: 0.9,
    opacity: 0.78,
    blur: 1,
  },
  { x: 30, y: 62, w: 23, rot: -3, ry: -9, rx: 2, dur: 32, delay: -8, ratio: 1.4, scale: 1 },
  { x: 60, y: 57, w: 18, rot: 7, ry: 12, rx: -4, dur: 25, delay: -14, ratio: 0.82, scale: 0.92 },
  {
    x: 83,
    y: 50,
    w: 14,
    rot: -5,
    ry: -14,
    rx: 3,
    dur: 29,
    delay: -5,
    ratio: 1.3,
    scale: 0.88,
    opacity: 0.82,
  },
];

/**
 * Photo Mobile: one hero print and smaller prints hanging at different
 * heights. x/y are percentages, w is vw, and strings reach the top rod.
 */
export const MOBILE_SLOTS: LayoutSlot[] = [
  { x: 30, y: 18, w: 38, rot: -1, dur: 20, delay: 0, ratio: 1.5 },
  { x: 69, y: 33, w: 13, rot: 2, dur: 18, delay: -3, ratio: 0.8 },
  { x: 83, y: 44, w: 12, rot: -2, dur: 22, delay: -7, ratio: 1.3 },
  { x: 70, y: 59, w: 14, rot: 3, dur: 19, delay: -4, ratio: 1.2 },
  { x: 85, y: 69, w: 11, rot: -3, dur: 21, delay: -9, ratio: 0.8 },
  { x: 12, y: 61, w: 15, rot: 2, dur: 23, delay: -5, ratio: 1.3 },
];

export interface TileSlot {
  r: number;
  c: number;
  rs: number;
  cs: number;
}

/**
 * Shifting Tiles: a 4 × 4 mosaic made of eight different photos.
 * The layout interlocks large and small tiles like Apple's screensaver.
 */
export const TILE_SLOTS: TileSlot[] = [
  { r: 1, c: 1, rs: 2, cs: 1 },
  { r: 1, c: 2, rs: 2, cs: 2 },
  { r: 1, c: 4, rs: 2, cs: 1 },
  { r: 3, c: 1, rs: 1, cs: 2 },
  { r: 3, c: 3, rs: 1, cs: 1 },
  { r: 3, c: 4, rs: 2, cs: 1 },
  { r: 4, c: 1, rs: 1, cs: 1 },
  { r: 4, c: 2, rs: 1, cs: 2 },
];
