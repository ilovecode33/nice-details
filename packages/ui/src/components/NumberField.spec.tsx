import { describe, expect, test } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { expectComponentSnapshot } from "../test-utils/snapshot";
import { NumberField } from "./NumberField";

function Controlled({ initial = "5", ...props }: { initial?: string; min?: number; max?: number }) {
  const [value, setValue] = useState(initial);
  return (
    <NumberField
      aria-label="Count"
      value={value}
      step={5}
      onChange={(event) => setValue(event.target.value)}
      {...props}
    />
  );
}

describe("NumberField", () => {
  test("renders a number input between a minus and a plus button", () => {
    render(<NumberField aria-label="Count" />);
    const input = screen.getByLabelText("Count");
    expect(input).toHaveAttribute("type", "number");
    const buttons = screen.getAllByRole("button");
    expect(buttons[0]).toHaveAccessibleName("Decrease");
    expect(buttons[1]).toHaveAccessibleName("Increase");
    expect(buttons[0].nextElementSibling).toBe(input);
    expect(input.nextElementSibling).toBe(buttons[1]);
  });

  test("steps the value with the buttons and reports it through onChange", () => {
    render(<Controlled />);
    const input = screen.getByLabelText("Count") as HTMLInputElement;
    fireEvent.click(screen.getByRole("button", { name: "Increase" }));
    expect(input.value).toBe("10");
    fireEvent.click(screen.getByRole("button", { name: "Decrease" }));
    fireEvent.click(screen.getByRole("button", { name: "Decrease" }));
    expect(input.value).toBe("0");
  });

  test("clamps to min/max and disables the button at the bound", () => {
    render(<Controlled initial="8" min={0} max={10} />);
    const input = screen.getByLabelText("Count") as HTMLInputElement;
    fireEvent.click(screen.getByRole("button", { name: "Increase" }));
    expect(input.value).toBe("10");
    expect(screen.getByRole("button", { name: "Increase" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Decrease" })).toBeEnabled();
  });

  test("works uncontrolled and disables both buttons when disabled", () => {
    const { rerender } = render(<NumberField aria-label="Count" defaultValue={1} />);
    fireEvent.click(screen.getByRole("button", { name: "Increase" }));
    expect((screen.getByLabelText("Count") as HTMLInputElement).value).toBe("2");

    rerender(<NumberField aria-label="Count" defaultValue={1} disabled />);
    expect(screen.getByRole("button", { name: "Increase" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Decrease" })).toBeDisabled();
  });

  test("invokes onValueChange with the parsed number on step and typing", () => {
    const received: number[] = [];
    render(
      <NumberField
        aria-label="Copies"
        defaultValue={2}
        min={1}
        max={5}
        onValueChange={(v) => received.push(v)}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Increase" }));
    fireEvent.change(screen.getByLabelText("Copies"), { target: { value: "4" } });
    fireEvent.change(screen.getByLabelText("Copies"), { target: { value: "" } });
    expect(received).toEqual([3, 4]);
  });

  test("matches its structural snapshot", () => {
    expectComponentSnapshot(<NumberField aria-label="Count" />);
  });
});
