import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { generatePersonalizedAccent } from "@ilovecode33/ui-tokens";
import { expectComponentSnapshot } from "../test-utils/snapshot";
import { PersonalizedAccentSheet } from "./PersonalizedAccentSheet";

afterEach(cleanup);

const snapNoop = () => {};

describe("PersonalizedAccentSheet", () => {
  test("walks step by step through the four questions with a stepper, previews, and confirms", () => {
    const onConfirm = vi.fn();
    const onClose = vi.fn();

    render(
      <PersonalizedAccentSheet
        open
        existingConfig={null}
        resolvedTheme="light"
        onUseExisting={vi.fn()}
        onConfirm={onConfirm}
        onClose={onClose}
      />,
    );

    expect(screen.getByRole("dialog", { name: "Personalize theme color" })).toBeInTheDocument();
    expect(screen.getByText("Step 1 of 5")).toBeInTheDocument();
    // Only the active question is shown on screen at a time.
    expect(screen.getByRole("radio", { name: "Forest" })).toBeInTheDocument();
    expect(screen.queryByRole("radio", { name: "Vivid" })).not.toBeInTheDocument();

    // Step 1 -> Step 2
    fireEvent.click(screen.getByRole("radio", { name: "Forest" }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("Step 2 of 5")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: "Vivid" }));

    // Step 2 -> Back to Step 1 -> Next -> Next to Step 3
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByText("Step 1 of 5")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Forest" })).toHaveAttribute("aria-checked", "true");
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    // Step 3 -> Step 4
    expect(screen.getByText("Step 3 of 5")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: "Cool" }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    // Step 4 -> Step 5 (Preview)
    expect(screen.getByText("Step 4 of 5")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: "Bold & expressive" }));
    fireEvent.click(screen.getByRole("button", { name: "Generate color" }));
    expect(screen.getByText("Step 5 of 5")).toBeInTheDocument();
    expect(screen.getByText("Generated palette")).toBeInTheDocument();

    // User can go back to adjust answers without losing selection, or jump directly via stepper.
    fireEvent.click(screen.getByRole("button", { name: "Adjust answers" }));
    expect(screen.getByText("Step 1 of 5")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Forest" })).toHaveAttribute("aria-checked", "true");

    fireEvent.click(screen.getByRole("button", { name: "Generated palette" }));
    expect(screen.getByText("Step 5 of 5")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Apply color" }));

    expect(onConfirm).toHaveBeenCalledOnce();
    const expected = generatePersonalizedAccent({
      moment: "forest",
      energy: "vivid",
      tone: "cool",
      focus: "bold",
    });
    expect(onConfirm).toHaveBeenCalledWith({
      version: expected.version,
      hue: expected.hue,
      saturation: expected.saturation,
      answers: expected.answers,
    });
  });

  test("prompts to use current color or regenerate when a custom accent already exists", () => {
    const existing = generatePersonalizedAccent({
      moment: "dawn",
      energy: "calm",
      tone: "warm",
      focus: "deep",
    });
    const onUseExisting = vi.fn();
    const onConfirm = vi.fn();

    render(
      <PersonalizedAccentSheet
        open
        existingConfig={{
          version: existing.version,
          hue: existing.hue,
          saturation: existing.saturation,
          answers: existing.answers,
        }}
        resolvedTheme="dark"
        onUseExisting={onUseExisting}
        onConfirm={onConfirm}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByRole("dialog", { name: "Your personalized color" })).toBeInTheDocument();
    expect(screen.getAllByText(existing.palette.dark.accent.toUpperCase()).length).toBeGreaterThan(
      0,
    );

    fireEvent.click(screen.getByRole("button", { name: "Use current color" }));
    expect(onUseExisting).toHaveBeenCalledOnce();

    // Switching to regenerate pre-fills saved answers and starts at step 1 of the wizard.
    fireEvent.click(screen.getByRole("button", { name: "Generate new color" }));
    expect(screen.getByText("Step 1 of 5")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Dawn" })).toHaveAttribute("aria-checked", "true");
    fireEvent.click(screen.getByRole("radio", { name: "Twilight" }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(screen.getByRole("button", { name: "Generate color" }));
    fireEvent.click(screen.getByRole("button", { name: "Apply color" }));

    expect(onConfirm).toHaveBeenCalledOnce();
    expect(onConfirm.mock.calls[0]?.[0].answers.moment).toBe("twilight");
  });

  test("matches its structural snapshot", () => {
    expectComponentSnapshot(
      <PersonalizedAccentSheet
        open
        existingConfig={null}
        resolvedTheme="light"
        onUseExisting={snapNoop}
        onConfirm={snapNoop}
        onClose={snapNoop}
      />,
    );
  });
});
