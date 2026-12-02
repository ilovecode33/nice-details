import { TILE_VW } from "../geometry";
import { DEFAULT_WALL_PARAMS } from "../params";
import {
  DEFAULT_LIGHT,
  VIRTUAL_STAGE_PX,
  type FrameLighting,
  type FrameLightingInput,
  type FrameLightingSet,
  type MultiFrameLightingInput,
} from "./types";

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function legacyGain(
  base: number,
  random: number,
  refBase: number,
  refRandom: number,
  jitter: number,
  depth = 0,
  depthTerm = 0,
  refDepthTerm = 0,
): number {
  const value = base + depth * depthTerm + jitter * random;
  const reference = refBase + depth * refDepthTerm + jitter * refRandom;
  if (Math.abs(reference) < 1e-6) return 1;
  return clamp(value / reference, 0.1, 4);
}

/**
 * Compute where one frame's shadow lands on the wall and how it looks.
 *
 * Pure: no DOM, no randomness beyond the caller's stable `jitter`, and no
 * viewport width — every quantity is expressed in cqw or dimensionless so the
 * preview and the fullscreen TV resolve identically.
 */
export function computeFrameLighting(input: FrameLightingInput): FrameLighting {
  const light = input.light ?? DEFAULT_LIGHT;
  const aspect = input.aspect > 0 ? input.aspect : 16 / 9;
  const { frame, geometry, params } = input;
  const jitter = clamp(input.jitter ?? 0.5, 0, 1);

  const centerX = frame.x + geometry.widthPct / 2;
  const centerY = frame.y + (geometry.widthPct * aspect) / geometry.ratio / 2;
  const frameZ = Math.max(0, frame.z);

  const separation = Math.max(1, light.z - frameZ);
  const throwFactor = Math.min(2.5, frameZ / separation);

  const depth = frameZ / 100;
  const D = DEFAULT_WALL_PARAMS;
  const gainX = legacyGain(
    params.shadowXBase,
    params.shadowXRandom,
    D.shadowXBase,
    D.shadowXRandom,
    jitter,
  );
  const gainY = legacyGain(
    params.shadowYBase,
    params.shadowYRandom,
    D.shadowYBase,
    D.shadowYRandom,
    jitter,
    depth,
    params.shadowYDepth,
    D.shadowYDepth,
  );
  const gainBlur = legacyGain(
    params.shadowBlurBase,
    params.shadowBlurRandom,
    D.shadowBlurBase,
    D.shadowBlurRandom,
    jitter,
    depth,
    params.shadowBlurDepth,
    D.shadowBlurDepth,
  );
  const gainSpread = legacyGain(
    -params.shadowSpreadRandom,
    params.shadowSpreadBase,
    -D.shadowSpreadRandom,
    D.shadowSpreadBase,
    jitter,
  );

  const shadowX = throwFactor * (centerX - light.x) * TILE_VW * gainX;
  const shadowY = ((throwFactor * (centerY - light.y) * TILE_VW) / aspect) * gainY;

  const shadowBlur = (0.12 + Math.max(0, light.radius) * throwFactor) * gainBlur;
  const shadowSpread = shadowBlur * 0.12 * gainSpread;

  const nx = (centerX - light.x) / 50;
  const ny = (centerY - light.y) / 100;
  const wallDistanceSq = nx * nx + ny * ny;
  const attenuation = 1 / (1 + 0.35 * wallDistanceSq);

  const softness = 1 / (1 + shadowBlur * 0.06);
  const variation = 0.9 + jitter * 0.2;
  const shadowAlpha = clamp(
    (params.shadowAlphaBase + params.shadowAlphaRandom * 0.5) *
      Math.max(0, light.intensity) *
      attenuation *
      softness *
      variation,
    0.03,
    0.6,
  );

  const pxPerTilePct = (TILE_VW * VIRTUAL_STAGE_PX) / 100;
  const pxPerStagePct = (TILE_VW * VIRTUAL_STAGE_PX) / (100 * aspect);
  const dxPx = (centerX - light.x) * pxPerTilePct;
  const dyPx = (centerY - light.y) * pxPerStagePct;
  const distance = Math.sqrt(dxPx * dxPx + dyPx * dyPx + separation * separation);
  const cosine = separation / distance;

  const highlight = clamp(
    (params.highlightBase + params.highlightRandom * 0.5) *
      Math.max(0, light.intensity) *
      (0.4 + 0.6 * cosine) *
      (0.7 + 0.3 * attenuation) *
      variation,
    0,
    0.4,
  );

  return {
    shadowX,
    shadowY,
    shadowBlur,
    shadowSpread,
    shadowAlpha,
    highlight,
    distance,
    throwFactor,
  };
}

/** Solve a frame against any number of lights. Empty input falls back to the default spot. */
export function computeFrameLightingMulti(input: MultiFrameLightingInput): FrameLightingSet {
  const lights = input.lights?.length ? input.lights : [DEFAULT_LIGHT];
  const shadows = lights.map((light) => computeFrameLighting({ ...input, light }));
  const highlight = clamp(
    shadows.reduce((sum, shadow) => sum + shadow.highlight, 0),
    0,
    0.4,
  );
  return { shadows, highlight };
}
