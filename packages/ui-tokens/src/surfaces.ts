/** Theme-dependent surface, semantic and shadow colors. */
export interface Surfaces {
  bg: string;
  bgElevated: string;
  bgElevated2: string;
  bgGlass: string;
  text: string;
  textDim: string;
  textFaint: string;
  border: string;
  borderStrong: string;
  danger: string;
  dangerSoft: string;
  success: string;
  successSoft: string;
  track: string;
  knobBorder: string;
  scrim: string;
  shadowSm: string;
  shadowMd: string;
}

/** Light and dark surface token sets. */
export const SURFACES: Record<"light" | "dark", Surfaces> = {
  light: {
    bg: "#f2f3f7",
    bgElevated: "#ffffff",
    bgElevated2: "#f7f8fa",
    bgGlass: "rgba(255,255,255,0.78)",
    text: "#15171c",
    textDim: "#5a6270",
    textFaint: "#8b93a1",
    border: "rgba(0,0,0,0.09)",
    borderStrong: "rgba(0,0,0,0.16)",
    danger: "#c62828",
    dangerSoft: "rgba(198,40,40,0.1)",
    success: "#1b7f3a",
    successSoft: "rgba(27,127,58,0.12)",
    track: "rgba(0,0,0,0.14)",
    knobBorder: "#ffffff",
    scrim: "rgba(0,0,0,0.4)",
    shadowSm: "0 2px 8px rgba(0,0,0,0.08)",
    shadowMd: "0 8px 24px rgba(0,0,0,0.14)",
  },
  dark: {
    bg: "#0a0b0f",
    bgElevated: "#12141a",
    bgElevated2: "#191c24",
    bgGlass: "rgba(18,20,26,0.72)",
    text: "#f2f3f7",
    textDim: "#9aa1b0",
    textFaint: "#666e7e",
    border: "rgba(255,255,255,0.08)",
    borderStrong: "rgba(255,255,255,0.16)",
    danger: "#ff6b6b",
    dangerSoft: "rgba(255,107,107,0.14)",
    success: "#7ee787",
    successSoft: "rgba(126,231,135,0.14)",
    track: "rgba(255,255,255,0.14)",
    knobBorder: "#0a0b0f",
    scrim: "rgba(0,0,0,0.6)",
    shadowSm: "0 2px 8px rgba(0,0,0,0.28)",
    shadowMd: "0 8px 24px rgba(0,0,0,0.36)",
  },
};

/** CSS variable name for each surface key. Shared by the CSS/Swift generators. */
export const SURFACE_VARS: Record<keyof Surfaces, string> = {
  bg: "--bg",
  bgElevated: "--bg-elevated",
  bgElevated2: "--bg-elevated-2",
  bgGlass: "--bg-glass",
  text: "--text",
  textDim: "--text-dim",
  textFaint: "--text-faint",
  border: "--border",
  borderStrong: "--border-strong",
  danger: "--danger",
  dangerSoft: "--danger-soft",
  success: "--success",
  successSoft: "--success-soft",
  track: "--track",
  knobBorder: "--knob-border",
  scrim: "--scrim",
  shadowSm: "--shadow-sm",
  shadowMd: "--shadow-md",
};
