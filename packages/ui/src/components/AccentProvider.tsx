import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ACCENT_PALETTES,
  CUSTOM_ACCENT,
  DEFAULT_ACCENT,
  buildCustomAccentPalette,
  type Accent,
  type AccentChoice,
  type CustomAccentConfig,
} from "@ilovecode33/ui-tokens";
import {
  AccentContext,
  STORAGE_KEY,
  readSaved,
  readSavedCustomAccent,
  saveCustomAccent,
} from "../hooks/useAccent";
import type { AccentValue } from "@ilovecode33/ui-types";
import { useTheme } from "../hooks/useTheme";

/** Token definitions are owned by `@ilovecode33/ui-tokens` and re-exported for API stability. */
export {
  ACCENTS,
  ACCENT_PALETTES,
  CUSTOM_ACCENT,
  DEFAULT_ACCENT,
  type Accent,
  type AccentChoice,
  type CustomAccentConfig,
  type Palette,
} from "@ilovecode33/ui-tokens";

/**
 * Provides the active accent and optional personalized custom accent to descendants via context.
 * Restores a saved accent on mount (falling back to `defaultAccent`) and persists
 * changes to localStorage and the `data-accent` attribute. Palette variables are set
 * on <html> before paint so a restored accent never flashes the default color.
 */
export function AccentProvider({
  children,
  defaultAccent = DEFAULT_ACCENT,
}: {
  children: ReactNode;
  defaultAccent?: Accent;
}) {
  const [customAccent, setCustomAccentState] = useState<CustomAccentConfig | null>(() => {
    const saved = readSavedCustomAccent();
    return saved.status === "ok" ? saved.value : null;
  });
  const customAccentRef = useRef<CustomAccentConfig | null>(customAccent);
  const [accent, setAccentState] = useState<AccentChoice>(() =>
    readSaved(defaultAccent, customAccent !== null),
  );
  const { resolved } = useTheme();

  const setCustomAccent = useCallback((config: CustomAccentConfig) => {
    customAccentRef.current = config;
    setCustomAccentState(config);
    saveCustomAccent(config);
  }, []);

  const setAccent = useCallback((next: AccentChoice) => {
    if (next === CUSTOM_ACCENT && customAccentRef.current === null) return;
    setAccentState(next);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-accent", accent);
    try {
      localStorage.setItem(STORAGE_KEY, accent);
    } catch {
      /* ignore */
    }
  }, [accent]);

  // Apply the palette as inline variables on <html> before paint so a saved
  // mood never flashes the default color.
  useLayoutEffect(() => {
    const palette =
      accent === CUSTOM_ACCENT && customAccent
        ? buildCustomAccentPalette(customAccent.hue, customAccent.saturation)[resolved]
        : ACCENT_PALETTES[accent === CUSTOM_ACCENT ? defaultAccent : accent][resolved];
    const root = document.documentElement;
    root.style.setProperty("--accent", palette.accent);
    root.style.setProperty("--accent-ink", palette.ink);
    root.style.setProperty("--accent-soft", palette.soft);
    root.style.setProperty("--accent-glow", palette.glow);
    root.style.setProperty("--accent-tint", palette.tint);
    root.style.setProperty(
      "--bg-gradient",
      `radial-gradient(1100px 700px at 12% -12%, ${palette.tint}, transparent 60%), radial-gradient(900px 620px at 92% -4%, ${palette.tint}, transparent 55%)`,
    );
  }, [accent, customAccent, defaultAccent, resolved]);

  const value = useMemo<AccentValue>(
    () => ({ accent, setAccent, customAccent, setCustomAccent }),
    [accent, setAccent, customAccent, setCustomAccent],
  );
  return <AccentContext.Provider value={value}>{children}</AccentContext.Provider>;
}
