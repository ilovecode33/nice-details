import { describe, expect, test } from "vitest";
import { render, screen } from "@testing-library/react";
import { expectComponentSnapshot } from "../test-utils/snapshot";
import { FormField } from "./FormField";
describe("FormField", () => {
  test("associates a hint with the control", () => {
    render(
      <FormField label="Email" hint="Work email">
        <input />
      </FormField>,
    );
    const control = screen.getByRole("textbox", { name: "Email" });
    const describedBy = control.getAttribute("aria-describedby");

    expect(describedBy).toBeTruthy();
    expect(document.getElementById(describedBy!)).toHaveTextContent("Work email");
    expect(control).not.toHaveAttribute("aria-invalid");
  });

  test("associates an error with the control and announces it", () => {
    render(
      <FormField label="Email" hint="Work email" error="Required">
        <input />
      </FormField>,
    );
    const control = screen.getByRole("textbox", { name: "Email" });
    const alert = screen.getByRole("alert");

    expect(control).toHaveAttribute("aria-invalid", "true");
    expect(control).toHaveAttribute("aria-describedby", alert.id);
    expect(alert).toHaveTextContent("Required");
    expect(screen.queryByText("Work email")).not.toBeInTheDocument();
  });

  test("renders multiple validation errors inside one alert list", () => {
    render(
      <FormField
        label="Album name"
        hint="Up to 20 characters"
        error={["Must be at least 4 characters", "Use letters, numbers, or spaces only"]}
      >
        <input />
      </FormField>,
    );
    const control = screen.getByRole("textbox", { name: "Album name" });
    const alert = screen.getByRole("alert");

    expect(control).toHaveAttribute("aria-invalid", "true");
    expect(control).toHaveAttribute("aria-describedby", alert.id);
    expect(alert.tagName).toBe("UL");
    expect(alert.querySelectorAll("li")).toHaveLength(2);
    expect(alert).toHaveTextContent("Must be at least 4 characters");
    expect(alert).toHaveTextContent("Use letters, numbers, or spaces only");
    expect(screen.queryByText("Up to 20 characters")).not.toBeInTheDocument();
  });

  test("treats an empty error array as valid and keeps the hint", () => {
    render(
      <FormField label="Album name" hint="Up to 20 characters" error={[]}>
        <input />
      </FormField>,
    );
    const control = screen.getByRole("textbox", { name: "Album name" });
    expect(control).not.toHaveAttribute("aria-invalid");
    expect(screen.getByText("Up to 20 characters")).toBeInTheDocument();
  });

  test("matches its structural snapshot", () => {
    expectComponentSnapshot(
      <FormField label="Email" error="Required">
        <input aria-label="Email" />
      </FormField>,
    );
  });
});
