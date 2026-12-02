import type { WallParams } from "../params";
import type { WallStyle } from "./types";

/**
 * Mulberry32 PRNG seeded by `seed`; the returned function yields values in
 * [0, 1). The same seed always rebuilds the same wall, so only the seed is saved.
 */
export function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Draw one frame's wood, mat and rail/sheen values from `random` using `params`. */
export function createWallStyle(random: () => number, params: WallParams): WallStyle {
  const roll = random();
  let wood: string;
  if (roll < 0.26) {
    wood = `hsl(${26 + random() * 8} ${6 + random() * 8}% ${7 + random() * 7}%)`;
  } else if (roll < 0.4) {
    wood = `hsl(${34 + random() * 8} ${14 + random() * 12}% ${52 + random() * 12}%)`;
  } else {
    const hue = 17 + random() * 22;
    const sat = 26 + random() * 24;
    const light = 15 + random() * 24;
    wood = `hsl(${hue.toFixed(1)} ${sat.toFixed(1)}% ${light.toFixed(1)}%)`;
  }

  const matRoll = random();
  const matTop = matRoll < 0.25 ? "#f8f3e7" : matRoll < 0.6 ? "#fbf8f0" : "#f1ead9";
  const matBottom = matRoll < 0.25 ? "#e7dfcd" : matRoll < 0.6 ? "#efe9dc" : "#e4dac6";

  return {
    wood,
    matTop,
    matBottom,
    railScale: params.railScaleMin + random() * (params.railScaleMax - params.railScaleMin),
    sheen: params.sheenMin + random() * (params.sheenMax - params.sheenMin),
    grainJitter: Math.round(random() * params.grainJitterRange * 2 - params.grainJitterRange),
    lightJitter: random(),
  };
}
