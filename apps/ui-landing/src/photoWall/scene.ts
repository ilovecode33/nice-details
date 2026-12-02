import {
  DEFAULT_LIGHT,
  DEFAULT_WALL_PARAMS,
  type VirtualLight,
  type WallParams,
} from "@ilovecode33/photo-wall";

/** A square stage gives a taller canvas: lights above, framed prints below. */
export const STAGE_ASPECT = 1;

/** Frames stay in the lower band so the upper area is free for the lights. */
export const WALL_PARAMS: WallParams = {
  ...DEFAULT_WALL_PARAMS,
  count: 3,
  safeTop: 52,
  safeBottom: 96,
  verticalJitter: 2,
  maxFrameHeight: 38,
  minFrameHeight: 18,
};

export interface DemoLight extends VirtualLight {
  id: string;
}

export const INITIAL_LIGHTS: DemoLight[] = [
  { ...DEFAULT_LIGHT, id: "l1", x: 30, y: 10, glowColor: "255, 244, 214" },
  {
    ...DEFAULT_LIGHT,
    id: "l2",
    x: 50,
    y: 8,
    z: 480,
    radius: 38,
    intensity: 0.65,
    glowColor: "214, 232, 255",
  },
  {
    ...DEFAULT_LIGHT,
    id: "l3",
    x: 70,
    y: 12,
    z: 420,
    radius: 30,
    intensity: 0.5,
    glowColor: "255, 224, 196",
  },
];

function artwork(from: string, to: string, accent: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="460"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="640" height="460" fill="url(#g)"/><circle cx="180" cy="150" r="120" fill="${accent}" opacity="0.45"/><circle cx="470" cy="330" r="170" fill="${accent}" opacity="0.22"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export const DEMO_PHOTOS = [
  artwork("#2b5876", "#4e4376", "#f7d08a"),
  artwork("#b23a0a", "#ff9a76", "#ffe6b0"),
  artwork("#1d6b4f", "#8fd694", "#f3e6b3"),
  artwork("#6a1b9a", "#c4a8f0", "#ffe0e0"),
  artwork("#8a6a00", "#d7ff5f", "#fff4c2"),
  artwork("#16324f", "#5a7d00", "#e8f0a0"),
].map((src, index) => ({ id: `p${index}`, src, width: 640, height: 460 }));

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/** Light x is tile-percent; a tile is 1.64× the stage and starts at -32%. */
export const lightToStageX = (x: number) => 1.64 * x - 32;
export const stageXToLight = (x: number) => (x + 32) / 1.64;
