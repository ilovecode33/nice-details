import type { Palette } from "./accents";
import { buildCustomAccentPalette, CUSTOM_ACCENT_VERSION } from "./customAccent";

/** Question 1 choices: atmosphere that anchors the base hue family. */
export const ACCENT_MOMENTS = ["dawn", "coast", "forest", "twilight", "golden"] as const;
export type AccentMoment = (typeof ACCENT_MOMENTS)[number];

/** Question 2 choices: saturation and visual energy. */
export const ACCENT_ENERGIES = ["calm", "balanced", "vivid"] as const;
export type AccentEnergy = (typeof ACCENT_ENERGIES)[number];

/** Question 3 choices: temperature shift toward warm or cool hues. */
export const ACCENT_TONES = ["warm", "neutral", "cool"] as const;
export type AccentTone = (typeof ACCENT_TONES)[number];

/** Question 4 choices: overall mood depth and crispness. */
export const ACCENT_FOCUSES = ["deep", "fresh", "bold"] as const;
export type AccentFocus = (typeof ACCENT_FOCUSES)[number];

/** Answers from the personalized accent questionnaire. */
export interface PersonalizedAccentAnswers {
  moment: AccentMoment;
  energy: AccentEnergy;
  tone: AccentTone;
  focus: AccentFocus;
}

/** Versioned persisted personalized accent configuration. */
export interface CustomAccentConfig {
  version: typeof CUSTOM_ACCENT_VERSION;
  hue: number;
  saturation: number;
  answers: PersonalizedAccentAnswers;
}

/** Generated personalized accent config paired with its resolved light and dark palettes. */
export interface GeneratedPersonalizedAccent extends CustomAccentConfig {
  palette: Record<"light" | "dark", Palette>;
}

/** Starting answers shown when opening the personalized accent builder for the first time. */
export const DEFAULT_PERSONALIZED_ACCENT_ANSWERS: PersonalizedAccentAnswers = {
  moment: "coast",
  energy: "balanced",
  tone: "neutral",
  focus: "fresh",
};

const MOMENT_BASE: Record<AccentMoment, { hue: number; saturation: number }> = {
  dawn: { hue: 14, saturation: 74 },
  coast: { hue: 210, saturation: 72 },
  forest: { hue: 148, saturation: 60 },
  twilight: { hue: 274, saturation: 66 },
  golden: { hue: 46, saturation: 76 },
};

const ENERGY_DELTA: Record<AccentEnergy, { hue: number; saturation: number }> = {
  calm: { hue: 6, saturation: -16 },
  balanced: { hue: 0, saturation: 0 },
  vivid: { hue: -6, saturation: 14 },
};

const TONE_HUE_SHIFT: Record<AccentTone, number> = {
  warm: -18,
  neutral: 0,
  cool: 18,
};

const FOCUS_DELTA: Record<AccentFocus, { hue: number; saturation: number }> = {
  deep: { hue: 8, saturation: 4 },
  fresh: { hue: -10, saturation: -4 },
  bold: { hue: 14, saturation: 10 },
};

function wrapHue(value: number): number {
  return ((Math.round(value) % 360) + 360) % 360;
}

function clampSaturation(value: number): number {
  return Math.min(90, Math.max(36, Math.round(value)));
}

/** Deterministically derives a personalized accent palette from the questionnaire answers. */
export function generatePersonalizedAccent(
  answers: PersonalizedAccentAnswers,
): GeneratedPersonalizedAccent {
  const base = MOMENT_BASE[answers.moment];
  const energy = ENERGY_DELTA[answers.energy];
  const focus = FOCUS_DELTA[answers.focus];

  const hue = wrapHue(base.hue + energy.hue + TONE_HUE_SHIFT[answers.tone] + focus.hue);
  const saturation = clampSaturation(base.saturation + energy.saturation + focus.saturation);
  const palette = buildCustomAccentPalette(hue, saturation);

  return {
    version: CUSTOM_ACCENT_VERSION,
    hue,
    saturation,
    answers: { ...answers },
    palette,
  };
}
