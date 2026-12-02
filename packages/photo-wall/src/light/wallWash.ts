import { TILE_VW } from "../geometry";
import { DEFAULT_LIGHT, type FrameLighting, type VirtualLight, type WallGlow } from "./types";

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Map the virtual light onto the wall-light overlay in stage percentages and cqw. */
export function computeWallGlow(light: VirtualLight = DEFAULT_LIGHT): WallGlow {
  return {
    xPct: TILE_VW * light.x - 32,
    yPct: light.y,
    sizeCqw: Math.max(20, Math.abs(light.radius) * 2.4),
    alpha: clamp(0.42 * Math.max(0, light.intensity), 0, 0.85),
    color: light.glowColor ?? "255, 250, 236",
  };
}

/** Wall wash for every light, in the same order as the input. */
export function computeWallGlows(lights?: VirtualLight[]): WallGlow[] {
  const active = lights?.length ? lights : [DEFAULT_LIGHT];
  return active.map(computeWallGlow);
}

/** Paint one box-shadow layer per light, plus the shared contact line. */
export function formatFrameShadow(shadows: FrameLighting[]): string {
  const contact = "0 0.12cqw 0.3cqw rgba(36, 26, 15, 0.16)";
  const layers = shadows.flatMap((shadow) => {
    const x = shadow.shadowX.toFixed(3);
    const y = shadow.shadowY.toFixed(3);
    const blur = shadow.shadowBlur.toFixed(3);
    const spread = shadow.shadowSpread.toFixed(3);
    const alpha = shadow.shadowAlpha.toFixed(3);
    const soft = (shadow.shadowAlpha * 0.42).toFixed(3);
    return [
      `calc(${x} * 1cqw) calc(${y} * 1cqw) calc(${blur} * 1cqw) calc(${spread} * 1cqw) rgba(38, 27, 16, ${alpha})`,
      `calc(${x} * 2.1cqw) calc(${y} * 2.3cqw) calc(${blur} * 2.1cqw) calc(${spread} * 1.7cqw) rgba(38, 27, 16, ${soft})`,
    ];
  });
  return [contact, ...layers].join(", ");
}

/** One wall-wash gradient per light, followed by the ambient falloff. */
export function formatWallGlow(glows: WallGlow[]): string {
  const washes = glows.map(
    (glow) =>
      `radial-gradient(${glow.sizeCqw.toFixed(1)}cqw ${glow.sizeCqw.toFixed(1)}cqw at ${glow.xPct.toFixed(2)}% ${glow.yPct.toFixed(2)}%, rgba(${glow.color}, ${glow.alpha.toFixed(3)}), transparent 72%)`,
  );
  return [
    ...washes,
    "radial-gradient(96% 64% at 50% 0%, rgba(255, 255, 255, 0.1), transparent 70%)",
    "radial-gradient(62% 62% at 88% 98%, rgba(84, 66, 43, 0.15), transparent 72%)",
  ].join(", ");
}
