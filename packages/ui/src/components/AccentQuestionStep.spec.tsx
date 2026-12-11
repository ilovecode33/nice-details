import { describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { AccentQuestionStep, type AccentQuestionStepProps } from "./AccentQuestionStep";

const baseProps: AccentQuestionStepProps = {
  legend: "Which atmosphere feels right?",
  options: [
    { value: "dawn", label: "Dawn", selected: true, onSelect: vi.fn() },
    { value: "coast", label: "Coast", selected: false, onSelect: vi.fn() },
  ],
  isFirstQuestion: true,
  isLastQuestion: false,
  cancelLabel: "Cancel",
  previousLabel: "Back",
  nextLabel: "Next",
  generateLabel: "Generate color",
  onClose: vi.fn(),
  onPrevious: vi.fn(),
  onNext: vi.fn(),
  onGenerate: vi.fn(),
};

describe("AccentQuestionStep", () => {
  test("marks the selected option with aria-checked and reports selections", () => {
    render(<AccentQuestionStep {...baseProps} />);
    expect(screen.getByRole("radio", { name: "Dawn" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: "Coast" })).toHaveAttribute("aria-checked", "false");
    fireEvent.click(screen.getByRole("radio", { name: "Coast" }));
    expect(baseProps.options[1].onSelect).toHaveBeenCalledTimes(1);
  });

  test("first question offers Cancel, later questions offer Back", () => {
    render(<AccentQuestionStep {...baseProps} hint="Answer four quick questions" />);
    expect(screen.getByText("Answer four quick questions")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
  });

  test("last question offers Generate instead of Next", () => {
    render(<AccentQuestionStep {...baseProps} isFirstQuestion={false} isLastQuestion />);
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(baseProps.onPrevious).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: /Generate color/ }));
    expect(baseProps.onGenerate).toHaveBeenCalledTimes(1);
  });
});
