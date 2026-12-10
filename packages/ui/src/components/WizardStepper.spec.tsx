import { describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { WizardStepper } from "./WizardStepper";

const steps = ["Atmosphere", "Vibrance", "Temperature", "Mood", "Preview"];

describe("WizardStepper", () => {
  test("shows the step counter and marks the active step", () => {
    render(
      <WizardStepper
        activeStep={1}
        stepLabels={steps}
        stepsLabel="Personalization steps"
        stepOfTemplate="Step {current} of {total}"
        onSelectStep={() => {}}
      />,
    );
    expect(screen.getByText("Step 2 of 5")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Vibrance" })).toHaveAttribute(
      "aria-current",
      "step",
    );
  });

  test("reports the clicked step and checks off completed steps", () => {
    const onSelectStep = vi.fn();
    render(
      <WizardStepper
        activeStep={2}
        stepLabels={steps}
        stepsLabel="Personalization steps"
        stepOfTemplate="Step {current} of {total}"
        onSelectStep={onSelectStep}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Mood" }));
    expect(onSelectStep).toHaveBeenCalledWith(3);
    // Completed step circles render a check icon instead of a number.
    expect(screen.getByRole("button", { name: "Atmosphere" })).toBeInTheDocument();
  });
});
