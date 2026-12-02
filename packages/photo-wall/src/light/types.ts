import type { FrameGeometry } from "../geometry";
import type { WallParams } from "../params";
import type { WallFrame } from "../tiles";

/** Reference width of the virtual stage (matches the gallery's preview stage). */
export const VIRTUAL_STAGE_PX = 1920;

/** A virtual light source: tile/stage position, depth, radius, intensity and tint. */
export interface VirtualLight {
  /** x position in tile-percent. Repeats per tile so the endless strip stays seamless. */
  x: number;
  /** y position in stage-percent; negative values sit above the screen (ceiling). */
  y: number;
  /** Distance in front of the wall, in virtual-stage px. Must exceed every frame z. */
  z: number;
  /** Emitter radius in cqw — drives penumbra width and the glow size. */
  radius: number;
  /** Relative brightness. 1 is the reference warm ceiling spot. */
  intensity: number;
  /** Tint of the light's wash as an RGB triplet, e.g. '255, 250, 236'. */
  glowColor?: string;
}

/** A broad warm ceiling spot above the centre of the wall. */
export const DEFAULT_LIGHT: VirtualLight = {
  x: 50,
  y: -10,
  z: 600,
  radius: 48,
  intensity: 1,
};

/** One frame's lighting result: shadow offset/blur/spread/alpha, highlight and diagnostics. */
export interface FrameLighting {
  /** Shadow cast on the wall, in cqw (CSS multiplies by 1cqw). */
  shadowX: number;
  shadowY: number;
  /** Penumbra width and outline growth, in cqw. */
  shadowBlur: number;
  shadowSpread: number;
  /** Peak and soft shadow alpha. */
  shadowAlpha: number;
  /** Ceiling-light catch on the top bevel, 0..1. */
  highlight: number;
  /** Light-to-frame distance in virtual-stage px (exposed for tests/tuning). */
  distance: number;
  /** Projection factor (t - 1); also exposed for tuning and tests. */
  throwFactor: number;
}

/** Inputs for `computeFrameLighting`: frame, solved geometry, light, params, aspect and jitter. */
export interface FrameLightingInput {
  frame: WallFrame;
  /** The SOLVED geometry (real image ratio), not the procedural fallback. */
  geometry: FrameGeometry;
  light?: VirtualLight;
  params: WallParams;
  /** Viewport width / height, used to convert vertical stage units to cqw. */
  aspect: number;
  /** Stable per-frame variation (0..1) from the seeded generator. */
  jitter?: number;
}

/** Composite lighting result for one frame under multiple lights. */
export interface FrameLightingSet {
  /** One entry per light, in the same order as the input; paint in that order. */
  shadows: FrameLighting[];
  /** Sum of all light contributions to the top bevel, clamped to 0..0.4. */
  highlight: number;
}

/** `FrameLightingInput` with a list of lights instead of a single one. */
export type MultiFrameLightingInput = Omit<FrameLightingInput, "light"> & {
  lights?: VirtualLight[];
};

/** Wall-wash parameters for one light, in stage percentages and cqw. */
export interface WallGlow {
  /** Horizontal position as a percent of the stage width. */
  xPct: number;
  /** Vertical position as a percent of the stage height (negative is above it). */
  yPct: number;
  /** Diameter of the soft pool on the wall, cqw. */
  sizeCqw: number;
  /** Strength of the warm ceiling wash, 0..1. */
  alpha: number;
  /** Tint as an RGB triplet, e.g. '255, 250, 236'. */
  color: string;
}
