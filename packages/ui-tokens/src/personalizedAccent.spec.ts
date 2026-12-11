import { describe, expect, test } from "vitest";
import {
  ACCENT_ENERGIES,
  ACCENT_FOCUSES,
  ACCENT_MOMENTS,
  ACCENT_TONES,
  DEFAULT_PERSONALIZED_ACCENT_ANSWERS,
  generatePersonalizedAccent,
  type PersonalizedAccentAnswers,
} from "./personalizedAccent";
import { CUSTOM_ACCENT_VERSION } from "./customAccent";

const DEFAULTS = DEFAULT_PERSONALIZED_ACCENT_ANSWERS;

function answers(patch: Partial<PersonalizedAccentAnswers>): PersonalizedAccentAnswers {
  return { ...DEFAULTS, ...patch };
}

describe("generatePersonalizedAccent", () => {
  test("returns a versioned config with hue, saturation, answers copy and palette", () => {
    const generated = generatePersonalizedAccent(DEFAULTS);
    expect(generated.version).toBe(CUSTOM_ACCENT_VERSION);
    expect(generated.hue).toBeGreaterThanOrEqual(0);
    expect(generated.hue).toBeLessThan(360);
    expect(generated.saturation).toBeGreaterThanOrEqual(36);
    expect(generated.saturation).toBeLessThanOrEqual(90);
    expect(generated.answers).toEqual(DEFAULTS);
    expect(generated.answers).not.toBe(DEFAULTS);
    expect(generated.palette.light.accent).toMatch(/^#[0-9a-f]{6}$/);
    expect(generated.palette.dark.accent).toMatch(/^#[0-9a-f]{6}$/);
  });

  test("is deterministic for the same answers", () => {
    expect(generatePersonalizedAccent(DEFAULTS)).toEqual(generatePersonalizedAccent(DEFAULTS));
  });

  test("coast + balanced + neutral + fresh resolves to hue 200 and saturation 68", () => {
    const generated = generatePersonalizedAccent(DEFAULTS);
    expect(generated.hue).toBe(200);
    expect(generated.saturation).toBe(68);
  });

  test("each moment produces a distinct base hue", () => {
    const hues = ACCENT_MOMENTS.map(
      (moment) => generatePersonalizedAccent(answers({ moment })).hue,
    );
    expect(new Set(hues).size).toBe(ACCENT_MOMENTS.length);
  });

  test("tone shifts hue warm < neutral < cool and wraps around 360", () => {
    const warm = generatePersonalizedAccent(answers({ tone: "warm" })).hue;
    const neutral = generatePersonalizedAccent(answers({ tone: "neutral" })).hue;
    const cool = generatePersonalizedAccent(answers({ tone: "cool" })).hue;
    expect(warm).toBe((neutral + 360 - 18) % 360);
    expect(cool).toBe((neutral + 18) % 360);
    expect(ACCENT_TONES).toContain("warm");
  });

  test("energy and focus move saturation within the 36-90 clamp", () => {
    for (const energy of ACCENT_ENERGIES) {
      for (const focus of ACCENT_FOCUSES) {
        const generated = generatePersonalizedAccent(answers({ energy, focus }));
        expect(generated.saturation).toBeGreaterThanOrEqual(36);
        expect(generated.saturation).toBeLessThanOrEqual(90);
        expect(generated.hue).toBeGreaterThanOrEqual(0);
        expect(generated.hue).toBeLessThan(360);
      }
    }
    const calm = generatePersonalizedAccent(answers({ energy: "calm" })).saturation;
    const vivid = generatePersonalizedAccent(answers({ energy: "vivid" })).saturation;
    expect(vivid).toBeGreaterThan(calm);
  });

  test("different answers produce different palettes", () => {
    expect(generatePersonalizedAccent(answers({ moment: "dawn" })).palette).not.toEqual(
      generatePersonalizedAccent(answers({ moment: "forest" })).palette,
    );
  });
});
