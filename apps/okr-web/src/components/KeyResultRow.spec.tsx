import { describe, expect, mock, test } from "bun:test";
import { fireEvent, render, screen } from "@testing-library/react";
import type { KeyResult } from "@ilovecode33/okr-shared";
import { UIFoundation } from "@ilovecode33/ui";
import { DICTIONARIES } from "../i18n";
import { KeyResultRow } from "./KeyResultRow";

const numericKr: KeyResult = {
  id: "kr-1",
  title: "Train",
  start: 0,
  target: 100,
  current: 40,
  weight: 5,
};

function renderRow(kr: KeyResult = numericKr, onUpdate: (value: number) => void = () => {}) {
  return render(
    <UIFoundation dictionaries={DICTIONARIES}>
      <KeyResultRow kr={kr} onUpdate={onUpdate} />
    </UIFoundation>,
  );
}

describe("KeyResultRow", () => {
  test("hides the save action until the value changes", () => {
    renderRow();

    expect(screen.getByText("Train")).toBeTruthy();
    expect(screen.getByText("40 of 100")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Save" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Increase Train value" }));
    expect(screen.getByRole("button", { name: "Save" })).toBeTruthy();
  });

  test("commits the edited value from the save action", () => {
    const onUpdate = mock(() => undefined);
    renderRow(numericKr, onUpdate);

    fireEvent.click(screen.getByRole("button", { name: "Increase Train value" }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(onUpdate).toHaveBeenCalledWith(45);
  });

  test("hides the save action again once the stored value caught up", () => {
    const { rerender } = renderRow();
    fireEvent.click(screen.getByRole("button", { name: "Increase Train value" }));
    expect(screen.getByRole("button", { name: "Save" })).toBeTruthy();

    rerender(
      <UIFoundation dictionaries={DICTIONARIES}>
        <KeyResultRow kr={{ ...numericKr, current: 45 }} onUpdate={() => {}} />
      </UIFoundation>,
    );

    expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
  });

  test("uses the key result step for the progress controls", () => {
    const onUpdate = mock(() => undefined);
    renderRow({ ...numericKr, step: 10 }, onUpdate);

    fireEvent.click(screen.getByRole("button", { name: "Increase Train value" }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(onUpdate).toHaveBeenCalledWith(50);
  });

  test("shows the description when the key result has one", () => {
    renderRow({ ...numericKr, description: "Sessions that actually happened." });

    expect(screen.getByText("Sessions that actually happened.")).toBeTruthy();
  });

  test("offers no delete action in the list row", () => {
    renderRow();

    expect(screen.queryByRole("button", { name: /delete key result/i })).toBeNull();
  });
});
