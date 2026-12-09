import type { AccentChoice, CustomAccentConfig, RadiusPreset } from "@ilovecode33/ui-tokens";

export type Theme = "system" | "light" | "dark";

export interface ThemeValue {
  theme: Theme;
  setTheme: (t: Theme) => void;
  /** The theme actually displayed (system is resolved to light/dark). */
  resolved: "light" | "dark";
  /** Global corner-radius tier (`sharp`, `default`, or `rounded`). */
  radius: RadiusPreset;
  setRadius: (r: RadiusPreset) => void;
}

export interface AccentValue {
  accent: AccentChoice;
  setAccent: (a: AccentChoice) => void;
  /** Saved personalized accent configuration, or `null` when none exists yet. */
  customAccent: CustomAccentConfig | null;
  /** Save and persist a personalized accent configuration. */
  setCustomAccent: (config: CustomAccentConfig) => void;
}

export interface ThemeSwitcherLabels {
  group?: string;
  system?: string;
  light?: string;
  dark?: string;
}

/** Localized strings for the personalized accent builder sheet. */
export interface AccentBuilderLabels {
  title?: string;
  existingTitle?: string;
  existingMessage?: string;
  useCurrent?: string;
  regenerate?: string;
  hint?: string;
  momentLabel?: string;
  momentDawn?: string;
  momentCoast?: string;
  momentForest?: string;
  momentTwilight?: string;
  momentGolden?: string;
  energyLabel?: string;
  energyCalm?: string;
  energyBalanced?: string;
  energyVivid?: string;
  toneLabel?: string;
  toneWarm?: string;
  toneNeutral?: string;
  toneCool?: string;
  focusLabel?: string;
  focusDeep?: string;
  focusFresh?: string;
  focusBold?: string;
  previewHeading?: string;
  previewLight?: string;
  previewDark?: string;
  previewSampleButton?: string;
  previewSampleBadge?: string;
  generate?: string;
  previous?: string;
  next?: string;
  stepsLabel?: string;
  stepOf?: string;
  backToQuestions?: string;
  confirm?: string;
  cancel?: string;
  close?: string;
}

export interface AccentSwitcherLabels {
  group?: string;
  warmth?: string;
  serenity?: string;
  growth?: string;
  gentle?: string;
  vitality?: string;
  custom?: string;
  builder?: AccentBuilderLabels;
}
