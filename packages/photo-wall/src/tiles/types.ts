/** Frame finishes, used to key the CSS frame classes. */
export type FrameKind = "black" | "walnut" | "oak" | "gold" | "cherry" | "ash";

export const FRAME_KINDS: FrameKind[] = ["black", "walnut", "oak", "gold", "cherry", "ash"];

/** One frame's procedural layout: tile position/size, ratio, finish, depth, tilt. */
export interface WallFrame {
  x: number;
  y: number;
  w: number;
  ratio: number;
  frame: FrameKind;
  /** Distance in front of the wall, in px. Difference drives parallax. */
  z: number;
  /** Tiny in-plane rotation, degrees. Keeps the wall from feeling CG-perfect. */
  tilt?: number;
}

/** One frame's decorative style: wood/mat colors and stable lighting variation. */
export interface WallStyle {
  wood: string;
  matTop: string;
  matBottom: string;
  railScale: number;
  sheen: number;
  grainJitter: number;
  /** Stable per-frame variation (0..1) consumed by the virtual-light solver. */
  lightJitter: number;
}

/** One repeatable segment of the endless Photo Wall. */
export interface WallTile {
  frames: WallFrame[];
  styles: WallStyle[];
}
