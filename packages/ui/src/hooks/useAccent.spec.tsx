import { afterEach, describe, expect, test } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import {
  ACCENT_ENERGIES,
  ACCENT_FOCUSES,
  ACCENT_MOMENTS,
  ACCENT_TONES,
  CUSTOM_ACCENT,
  buildCustomAccentPalette,
  contrastRatio,
  generatePersonalizedAccent,
  relativeLuminance,
} from "@ilovecode33/ui-tokens";
import { AccentProvider } from "../components/AccentProvider";
import { ThemeProvider } from "../components/ThemeProvider";
import {
  CUSTOM_ACCENT_BACKUP_KEY,
  CUSTOM_ACCENT_STORAGE_KEY,
  STORAGE_KEY,
  readSaved,
  readSavedCustomAccent,
  saveCustomAccent,
  useAccent,
} from "./useAccent";

function hexToRgb(hex: string) {
  return {
    r: Number.parseInt(hex.slice(1, 3), 16),
    g: Number.parseInt(hex.slice(3, 5), 16),
    b: Number.parseInt(hex.slice(5, 7), 16),
  };
}

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe("useAccent", () => {
  test("exposes the active accent and lets a consumer change it", () => {
    function Probe() {
      const { accent, setAccent } = useAccent();
      return <button onClick={() => setAccent("growth")}>{accent}</button>;
    }
    render(
      <ThemeProvider>
        <AccentProvider>
          <Probe />
        </AccentProvider>
      </ThemeProvider>,
    );
    const button = screen.getByRole("button");
    expect(button.textContent).toBeTruthy();
    fireEvent.click(button);
    expect(button).toHaveTextContent("growth");
  });

  test("persists custom accent with corrupt backup and newer-version protection", () => {
    const generated = generatePersonalizedAccent({
      moment: "coast",
      energy: "balanced",
      tone: "neutral",
      focus: "fresh",
    });
    const config = {
      version: generated.version,
      hue: generated.hue,
      saturation: generated.saturation,
      answers: generated.answers,
    };

    saveCustomAccent(config);
    expect(readSavedCustomAccent()).toEqual({ status: "ok", value: config });

    window.localStorage.setItem(STORAGE_KEY, CUSTOM_ACCENT);
    expect(readSaved("warmth", true)).toBe(CUSTOM_ACCENT);
    expect(readSaved("warmth", false)).toBe("warmth");

    // Corrupt payload is backed up rather than silently dropped.
    window.localStorage.setItem(CUSTOM_ACCENT_STORAGE_KEY, "{broken");
    expect(readSavedCustomAccent()).toEqual({ status: "none" });
    expect(window.localStorage.getItem(CUSTOM_ACCENT_BACKUP_KEY)).toBe("{broken");

    // Newer schema version is refused and never overwritten.
    const newer = JSON.stringify({ version: 99, hue: 120, saturation: 60 });
    window.localStorage.setItem(CUSTOM_ACCENT_STORAGE_KEY, newer);
    expect(readSavedCustomAccent()).toEqual({ status: "newer", version: 99 });
    saveCustomAccent(config);
    expect(window.localStorage.getItem(CUSTOM_ACCENT_STORAGE_KEY)).toBe(newer);
  });

  test("generates WCAG AA contrast-safe light and dark palettes for all questionnaire combinations", () => {
    const lightBgLum = relativeLuminance(hexToRgb("#f8f7f4"));
    const darkBgLum = relativeLuminance(hexToRgb("#111216"));

    for (const moment of ACCENT_MOMENTS) {
      for (const energy of ACCENT_ENERGIES) {
        for (const tone of ACCENT_TONES) {
          for (const focus of ACCENT_FOCUSES) {
            const result = generatePersonalizedAccent({ moment, energy, tone, focus });
            const lightAccentLum = relativeLuminance(hexToRgb(result.palette.light.accent));
            const lightInkLum = relativeLuminance(hexToRgb(result.palette.light.ink));
            const darkAccentLum = relativeLuminance(hexToRgb(result.palette.dark.accent));
            const darkInkLum = relativeLuminance(hexToRgb(result.palette.dark.ink));

            expect(contrastRatio(lightAccentLum, lightInkLum)).toBeGreaterThanOrEqual(4.5);
            expect(contrastRatio(lightAccentLum, lightBgLum)).toBeGreaterThanOrEqual(4.5);
            expect(contrastRatio(darkAccentLum, darkInkLum)).toBeGreaterThanOrEqual(4.5);
            expect(contrastRatio(darkAccentLum, darkBgLum)).toBeGreaterThanOrEqual(4.5);
          }
        }
      }
    }

    // Wraparound & out-of-range inputs are normalized safely.
    const edge = buildCustomAccentPalette(-30, 999);
    expect(edge.light.accent).toMatch(/^#[0-9a-f]{6}$/);
    expect(edge.dark.accent).toMatch(/^#[0-9a-f]{6}$/);
  });
});
