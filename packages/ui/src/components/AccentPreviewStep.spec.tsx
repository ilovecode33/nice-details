import { describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { ACCENT_PALETTES } from "@ilovecode33/ui-tokens";
import { AccentPreviewStep } from "./AccentPreviewStep";

const labels = {
  title: "t",
  existingTitle: "t",
  existingMessage: "t",
  useCurrent: "t",
  regenerate: "t",
  hint: "t",
  momentLabel: "t",
  momentDawn: "t",
  momentCoast: "t",
  momentForest: "t",
  momentTwilight: "t",
  momentGolden: "t",
  energyLabel: "t",
  energyCalm: "t",
  energyBalanced: "t",
  energyVivid: "t",
  toneLabel: "t",
  toneWarm: "t",
  toneNeutral: "t",
  toneCool: "t",
  focusLabel: "t",
  focusDeep: "t",
  focusFresh: "t",
  focusBold: "t",
  previewHeading: "Generated palette",
  previewLight: "Light",
  previewDark: "Dark",
  previewSampleButton: "Primary action",
  previewSampleBadge: "Selected",
  generate: "t",
  previous: "t",
  next: "t",
  stepsLabel: "t",
  stepOf: "t",
  backToQuestions: "t",
  confirm: "t",
  cancel: "t",
  close: "t",
};

describe("AccentPreviewStep", () => {
  test("shows the palette preview and reports Back and Confirm", () => {
    const onBack = vi.fn();
    const onConfirm = vi.fn();
    render(
      <AccentPreviewStep
        palettes={ACCENT_PALETTES.warmth}
        resolved="light"
        labels={labels}
        backLabel="Adjust answers"
        confirmLabel="Apply color"
        onBack={onBack}
        onConfirm={onConfirm}
      />,
    );
    expect(screen.getByText("Generated palette")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Adjust answers/ }));
    expect(onBack).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Apply color" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});
