import { z } from 'zod';
import type { AccentValue } from '@ilovecode33/ui-types';
import { createContext, useContext } from 'react';
import { ACCENTS, type Accent } from '@ilovecode33/ui-tokens';

export const AccentSchema = z.enum(ACCENTS);

export const STORAGE_KEY = 'gallery.accent';

/**
 * Read the persisted accent from `localStorage` (`gallery.accent`). A stored value
 * is accepted only when it appears in `ACCENTS`; missing, invalid, or inaccessible
 * storage falls back to `defaultAccent`, including during SSR.
 */
export function readSaved(defaultAccent: Accent): Accent {
  try {
    const parsed = AccentSchema.safeParse(localStorage.getItem(STORAGE_KEY));
    if (parsed.success) return parsed.data;
  } catch {
    /* storage unavailable */
  }
  return defaultAccent;
}

export const AccentContext = createContext<AccentValue | null>(null);

/**
 * Return the accent context (`accent` and `setAccent`) supplied by
 * `<AccentProvider>`. Throws when called outside that provider so consumers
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
  if (!ctx) throw new Error('useAccent must be used within <AccentProvider>');
  return ctx;
}
