import { describe, expect, test } from "@rstest/core";
import { fireEvent, render, screen } from "@testing-library/react";
import { expectComponentSnapshot } from "../test-utils/snapshot";
import { Stepper } from "./Stepper";

const snapNoop = () => {};

describe("Stepper", () => {
  test("increments and decrements within bounds", () => {
    let value = 2;
    const { rerender } = render(
      <Stepper label="Quantity" value={value} onChange={(v) => (value = v)} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Increase Quantity" }));
    expect(value).toBe(3);
    rerender(<Stepper label="Quantity" value={3} onChange={() => {}} max={3} />);
    expect(screen.getByRole("button", { name: "Increase Quantity" })).toBeDisabled();
  });

  test("commits a directly typed value and clamps it to the bounds", () => {
    let changed: number | undefined;
    render(
      <Stepper
        label="Quantity"
        value={3}
        min={1}
        max={5}
        onChange={(value) => (changed = value)}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Quantity: 3" }));
    const input = screen.getByRole("spinbutton", { name: "Quantity" });
    fireEvent.change(input, { target: { value: "9" } });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(changed).toBe(5);
    expect(screen.getByRole("button", { name: "Quantity: 3" })).toBeTruthy();
  });

  test("Escape cancels a direct edit", () => {
    let changed: number | undefined;
    render(<Stepper label="Quantity" value={3} onChange={(value) => (changed = value)} />);

    fireEvent.click(screen.getByRole("button", { name: "Quantity: 3" }));
    const input = screen.getByRole("spinbutton", { name: "Quantity" });
    fireEvent.change(input, { target: { value: "4" } });
    fireEvent.keyDown(input, { key: "Escape" });

    expect(changed).toBeUndefined();
    expect(screen.getByRole("button", { name: "Quantity: 3" })).toBeTruthy();
  });

  test("matches its structural snapshot", () => {
    expectComponentSnapshot(<Stepper label="Quantity" value={3} onChange={snapNoop} />);
  });
});
