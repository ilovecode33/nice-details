import { describe, expect, test } from "vitest";
import { render, screen } from "@testing-library/react";
import { ACCENT_PALETTES } from "@ilovecode33/ui-tokens";
import { PalettePreview } from "./PalettePreview";

const labels = {
  title: "Personalize theme color",
  existingTitle: "Your personalized color",
  existingMessage: "existing",
  useCurrent: "Use current color",
  regenerate: "Generate new color",
  hint: "hint",
  momentLabel: "moment",
  momentDawn: "Dawn",
  momentCoast: "Coast",
  momentForest: "Forest",
  momentTwilight: "Twilight",
  momentGolden: "Golden hour",
  energyLabel: "energy",
  energyCalm: "Calm",
  energyBalanced: "Balanced",
  energyVivid: "Vivid",
  toneLabel: "tone",
  toneWarm: "Warm",
  toneNeutral: "Neutral",
  toneCool: "Cool",
  focusLabel: "focus",
  focusDeep: "Deep focus",
  focusFresh: "Fresh & airy",
  focusBold: "Bold & expressive",
  previewHeading: "Generated palette",
  previewLight: "Light",
  previewDark: "Dark",
  previewSampleButton: "Primary action",
  previewSampleBadge: "Selected",
  generate: "Generate color",
  previous: "Back",
  next: "Next",
  stepsLabel: "Personalization steps",
  stepOf: "Step {current} of {total}",
  backToQuestions: "Adjust answers",
  confirm: "Apply color",
  cancel: "Cancel",
  close: "Close",
};

describe("PalettePreview", () => {
  test("shows both swatches, the active hex, and sample controls", () => {
    render(<PalettePreview palettes={ACCENT_PALETTES.warmth} resolved="light" labels={labels} />);
    expect(screen.getByText("Generated palette")).toBeInTheDocument();
    // Active palette hex is shown uppercase; the other hexes appear in the swatches.
    expect(screen.getAllByText("#B23A0A")).toHaveLength(2);
    expect(screen.getByText("#FF9A76")).toBeInTheDocument();
    // The sample row is decorative (aria-hidden), so assert on text instead of role.
    expect(screen.getByText("Primary action")).toBeInTheDocument();
  });
});
