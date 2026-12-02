import { DEFAULT_WALL_PARAMS, type WallParams } from "../params";
import { createSeededRandom, createWallStyle } from "./random";
import {
  FRAME_KINDS,
  type FrameKind,
  type WallFrame,
  type WallStyle,
  type WallTile,
} from "./types";

const round2 = (value: number) => Math.round(value * 100) / 100;
const heightInVh = (width: number, ratio: number) => (width * 1.64 * (16 / 9)) / ratio;

/** Lays out one repeatable Photo Wall tile deterministically from `random` and `params`. */
export function createWallTile(random: () => number, params: WallParams): WallTile {
  const count = params.count;
  const marginLeft = params.marginMin + random() * (params.marginMax - params.marginMin);
  const marginRight = params.marginMin + random() * (params.marginMax - params.marginMin);
  const gap = params.gap;
  const available = 100 - marginLeft - marginRight - gap * (count - 1);

  const weights = Array.from({ length: count }, () => 0.86 + random() * 0.28);
  if (random() < 0.55) {
    weights[Math.floor(random() * count)] *= 1.26;
  }
  const weightSum = weights.reduce((sum, weight) => sum + weight, 0);

  const frames: WallFrame[] = [];
  const styles: WallStyle[] = [];
  let x = marginLeft;
  let previousKind: FrameKind | null = null;

  for (let i = 0; i < count; i += 1) {
    const w = (weights[i] / weightSum) * available;
    const high = i % 2 === 0;

    let ratio = high
      ? 1.25 + random() * 0.5
      : random() < 0.42
        ? 0.78 + random() * 0.18
        : 1.15 + random() * 0.5;

    const rawHeight = heightInVh(w, ratio);
    if (rawHeight > params.maxFrameHeight) {
      ratio = (w * 1.64 * (16 / 9)) / params.maxFrameHeight;
    } else if (rawHeight < params.minFrameHeight) {
      ratio = (w * 1.64 * (16 / 9)) / params.minFrameHeight;
    }

    const h = heightInVh(w, ratio);
    const top = high
      ? params.safeTop + random() * params.verticalJitter
      : params.safeBottom - random() * params.verticalJitter - h;
    const y = (top + 32) / 1.64;

    let kind = FRAME_KINDS[Math.floor(random() * FRAME_KINDS.length)];
    if (kind === previousKind) {
      kind = FRAME_KINDS[(FRAME_KINDS.indexOf(kind) + 1) % FRAME_KINDS.length];
    }
    previousKind = kind;

    frames.push({
      x: round2(x),
      y: round2(y),
      w: round2(w),
      ratio: round2(ratio),
      frame: kind,
      z: Math.round(params.zMin + random() * (params.zMax - params.zMin)),
      tilt: round2((random() - 0.5) * params.tiltRange),
    });
    styles.push(createWallStyle(random, params));
    x += w + gap;
  }

  return { frames, styles };
}

/** Creates the two contrasting tiles that make up one endless wall. */
export function createWallTiles(seed: number, params?: WallParams): WallTile[] {
  const p = params ?? DEFAULT_WALL_PARAMS;
  const random = createSeededRandom(seed);
  return [createWallTile(random, p), createWallTile(random, p)];
}

/** Repeat `items` from `offset` into `count` slots, cycling back around when needed. */
export function wrapImages<T>(items: T[], offset: number, count: number): T[] {
  if (!items.length) return [];
  return Array.from({ length: count }, (_, index) => items[(offset + index) % items.length]);
}
