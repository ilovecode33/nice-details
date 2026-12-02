import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { UIFoundation } from "@ilovecode33/ui";
import { DICTIONARIES } from "../i18n";
import { KeyResultDraftRow } from "./KeyResultDraftRow";
import type { DraftKR } from "./objectiveDraft";

afterEach(cleanup);

const baseKr: DraftKR = {
  id: "kr-1",
  title: "Ship API",
  description: "",
  start: "0",
  target: "10",
  current: "4",
  weight: 2,
  step: 1,
};

describe("KeyResultDraftRow", () => {
  test("toggles collapsed summary to editable fields and triggers remove", () => {
    const onToggle = vi.fn();
    const onPatch = vi.fn();
    const onRemove = vi.fn();

    const { rerender } = render(
      <UIFoundation dictionaries={DICTIONARIES}>
        <ul>
          <KeyResultDraftRow
            kr={baseKr}
            index={0}
            expanded={false}
            panelId="panel-kr-1"
            onToggle={onToggle}
            onPatch={onPatch}
            onRemove={onRemove}
          />
        </ul>
      </UIFoundation>,
    );

    expect(screen.getByText("40%")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Expand key result 1" }));
    expect(onToggle).toHaveBeenCalledWith("kr-1");

    rerender(
      <UIFoundation dictionaries={DICTIONARIES}>
        <ul>
          <KeyResultDraftRow
            kr={baseKr}
            index={0}
            expanded
            panelId="panel-kr-1"
            onToggle={onToggle}
            onPatch={onPatch}
            onRemove={onRemove}
          />
        </ul>
      </UIFoundation>,
    );

    fireEvent.change(screen.getByLabelText("Key result 1"), { target: { value: "New KR" } });
    expect(onPatch).toHaveBeenCalledWith("kr-1", { title: "New KR" });

    fireEvent.click(screen.getByRole("button", { name: "Remove key result 1" }));
    expect(onRemove).toHaveBeenCalledWith("kr-1");
  });
});
