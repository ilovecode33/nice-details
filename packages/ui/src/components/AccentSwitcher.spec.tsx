import { afterEach, describe, expect, test } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { expectComponentSnapshot } from "../test-utils/snapshot";
import { UIFoundation } from "./UIFoundation";
import { AccentSwitcher } from "./AccentSwitcher";

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  document.documentElement.removeAttribute("data-accent");
});

describe("AccentSwitcher", () => {
  test("renders a labelled accent picker", () => {
    render(
      <UIFoundation>
        <AccentSwitcher labels={{ group: "Accent color" }} />
      </UIFoundation>,
    );
    expect(screen.getByRole("combobox", { name: "Accent color" })).toBeInTheDocument();
  });

  test("builds a personalized accent from the dropdown and prompts use-current vs regenerate next time", () => {
    render(
      <UIFoundation>
        <AccentSwitcher labels={{ group: "Accent color" }} />
      </UIFoundation>,
    );

    const trigger = screen.getByRole("combobox", { name: "Accent color" });

    // First click on Personalized opens the questionnaire modal directly.
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole("option", { name: "Personalized" }));
    expect(screen.getByRole("dialog", { name: "Personalize theme color" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("radio", { name: "Twilight" }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(screen.getByRole("button", { name: "Generate color" }));
    fireEvent.click(screen.getByRole("button", { name: "Apply color" }));

    expect(document.documentElement.getAttribute("data-accent")).toBe("custom");
    const firstAccentHex = document.documentElement.style.getPropertyValue("--accent");
    expect(firstAccentHex).toMatch(/^#[0-9a-f]{6}$/);

    // Switch back to a built-in preset.
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole("option", { name: "Serenity" }));
    expect(document.documentElement.getAttribute("data-accent")).toBe("serenity");

    // Clicking Personalized again now prompts to use current or regenerate.
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole("option", { name: "Personalized" }));
    expect(screen.getByRole("dialog", { name: "Your personalized color" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Use current color" }));
    expect(document.documentElement.getAttribute("data-accent")).toBe("custom");
    expect(document.documentElement.style.getPropertyValue("--accent")).toBe(firstAccentHex);

    // Clicking Personalized while already active also opens the prompt to allow regenerating.
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole("option", { name: "Personalized" }));
    fireEvent.click(screen.getByRole("button", { name: "Generate new color" }));
    fireEvent.click(screen.getByRole("radio", { name: "Forest" }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(screen.getByRole("button", { name: "Generate color" }));
    fireEvent.click(screen.getByRole("button", { name: "Apply color" }));

    const secondAccentHex = document.documentElement.style.getPropertyValue("--accent");
    expect(secondAccentHex).toMatch(/^#[0-9a-f]{6}$/);
    expect(secondAccentHex).not.toBe(firstAccentHex);
  });

  test("matches its structural snapshot", () => {
    expectComponentSnapshot(
      <UIFoundation>
        <AccentSwitcher labels={{ group: "Accent color" }} />
      </UIFoundation>,
    );
  });
});
