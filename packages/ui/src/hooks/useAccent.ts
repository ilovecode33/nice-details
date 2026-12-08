import { z } from "zod";
import type { AccentValue } from "@ilovecode33/ui-types";
import { createContext, useContext } from "react";
import {
  ACCENTS,
  ACCENT_ENERGIES,
  ACCENT_FOCUSES,
  ACCENT_MOMENTS,
  ACCENT_TONES,
  CUSTOM_ACCENT,
  CUSTOM_ACCENT_VERSION,
  type Accent,
  type AccentChoice,
  type CustomAccentConfig,
} from "@ilovecode33/ui-tokens";

export const AccentSchema = z.enum(ACCENTS);
export const AccentChoiceSchema = z.union([AccentSchema, z.literal(CUSTOM_ACCENT)]);

export const PersonalizedAccentAnswersSchema = z.object({
  moment: z.enum(ACCENT_MOMENTS),
  energy: z.enum(ACCENT_ENERGIES),
  tone: z.enum(ACCENT_TONES),
  focus: z.enum(ACCENT_FOCUSES),
});

export const CustomAccentConfigSchema = z.object({
  version: z.literal(CUSTOM_ACCENT_VERSION),
  hue: z.number().finite().min(0).max(359),
  saturation: z.number().finite().min(32).max(92),
  answers: PersonalizedAccentAnswersSchema,
});

export const STORAGE_KEY = "gallery.accent";
export const CUSTOM_ACCENT_STORAGE_KEY = "gallery.accent.custom";
export const CUSTOM_ACCENT_BACKUP_KEY = "gallery.accent.custom.corrupt";

export type CustomAccentReadResult =
  | { status: "ok"; value: CustomAccentConfig }
  | { status: "none" }
  | { status: "newer"; version: number };

/**
 * Parses a persisted custom accent JSON string with version checks.
 * Newer versions are refused; corrupt payloads are backed up rather than silently dropped.
 */
export function readSavedCustomAccent(): CustomAccentReadResult {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(CUSTOM_ACCENT_STORAGE_KEY);
  } catch {
    return { status: "none" };
  }
  if (raw === null) return { status: "none" };

  let decoded: unknown;
  try {
    decoded = JSON.parse(raw);
  } catch {
    backupCorruptCustomAccent(raw);
    return { status: "none" };
  }

  if (
    decoded &&
    typeof decoded === "object" &&
    "version" in decoded &&
    typeof (decoded as { version: unknown }).version === "number" &&
    (decoded as { version: number }).version > CUSTOM_ACCENT_VERSION
  ) {
    return { status: "newer", version: (decoded as { version: number }).version };
  }

  const parsed = CustomAccentConfigSchema.safeParse(decoded);
  if (parsed.success) return { status: "ok", value: parsed.data };

  backupCorruptCustomAccent(raw);
  return { status: "none" };
}

function backupCorruptCustomAccent(raw: string): void {
  try {
    localStorage.setItem(CUSTOM_ACCENT_BACKUP_KEY, raw);
  } catch {
    /* storage unavailable */
  }
}

/** Persists a custom accent unless storage holds a record from a newer schema version. */
export function saveCustomAccent(config: CustomAccentConfig): void {
  const existing = readSavedCustomAccent();
  if (existing.status === "newer") return;
  try {
    localStorage.setItem(CUSTOM_ACCENT_STORAGE_KEY, JSON.stringify(config));
  } catch {
    /* storage unavailable */
  }
}

/**
 * Read the persisted accent from `localStorage` (`gallery.accent`). Built-in presets
 * are always accepted; `"custom"` is accepted only when a valid custom accent exists.
 * Missing, invalid, or inaccessible storage falls back to `defaultAccent`, including during SSR.
 */
export function readSaved(defaultAccent: Accent, hasCustomAccent = false): AccentChoice {
  try {
    const parsed = AccentChoiceSchema.safeParse(localStorage.getItem(STORAGE_KEY));
    if (parsed.success) {
      if (parsed.data === CUSTOM_ACCENT) return hasCustomAccent ? CUSTOM_ACCENT : defaultAccent;
      return parsed.data;
    }
  } catch {
    /* storage unavailable */
  }
  return defaultAccent;
}

export const AccentContext = createContext<AccentValue | null>(null);

/**
 * Return the accent context (`accent`, `setAccent`, `customAccent`, and `setCustomAccent`)
 * supplied by `<AccentProvider>`. Throws when called outside that provider so consumers
 * always receive a non-null value.
 *
 * @example
 * ```tsx
 * function AccentAction() {
 *   const { accent, setAccent } = useAccent();
 *   return <button onClick={() => setAccent('serenity')}>Accent: {accent}</button>;
 * }
 * ```
 */
export function useAccent(): AccentValue {
  const ctx = useContext(AccentContext);
  if (!ctx) throw new Error("useAccent must be used within <AccentProvider>");
  return ctx;
}
