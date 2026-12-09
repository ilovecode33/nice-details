import { describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import type { Objective } from "@ilovecode33/okr-shared";
import { UIFoundation } from "@ilovecode33/ui";
import { DICTIONARIES } from "../i18n";
import { ObjectiveEditor } from "./ObjectiveEditor";

function renderEditor(
  onSave: (objective: Objective) => void = () => {},
  onClose: () => void = () => {},
  objective: Objective | null = null,
) {
  return render(
    <UIFoundation dictionaries={DICTIONARIES}>
      <ObjectiveEditor objective={objective} onSave={onSave} onClose={onClose} />
    </UIFoundation>,
  );
}

const SAMPLE_OBJECTIVE: Objective = {
  id: "obj-1",
  title: "Run half marathon",
  note: "",
  period: "2026 Q4",
  startDate: "2026-10-01",
  endDate: "2026-12-31",
  createdAt: "2026-10-01T00:00:00.000Z",
  updatedAt: "2026-10-01T00:00:00.000Z",
  keyResults: [
    {
      id: "kr-1",
      title: "Save for new running shoes",
      start: 0,
      target: 500,
      current: 320,
      weight: 4,
    },
  ],
};

describe("ObjectiveEditor", () => {
  test("requires a title before saving", () => {
    const onSave = vi.fn((_objective: Objective) => undefined);
    renderEditor(onSave);

    fireEvent.click(screen.getByRole("button", { name: "Save objective" }));

    expect(screen.getByRole("alert").textContent).toContain("Add a title for this objective.");
    expect(onSave).not.toHaveBeenCalled();
  });

  test("closes the quick length menu after choosing a length", async () => {
    renderEditor(vi.fn(() => undefined));

    fireEvent.click(screen.getByRole("combobox", { name: "Set period length" }));
    expect(screen.getByRole("listbox")).toBeTruthy();

    fireEvent.click(screen.getByText("3 months"));
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  test("saves the edited objective and calls onClose from cancel", () => {
    const onSave = vi.fn((_objective: Objective) => undefined);
    const onClose = vi.fn(() => undefined);
    renderEditor(onSave, onClose, SAMPLE_OBJECTIVE);

    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "New goal" } });
    fireEvent.click(screen.getByRole("button", { name: "Start date" }));
    fireEvent.click(screen.getByRole("button", { name: /October 5, 2026/ }));
    fireEvent.click(screen.getByRole("button", { name: "End date" }));
    fireEvent.click(screen.getByRole("button", { name: /December 20, 2026/ }));
    fireEvent.click(screen.getByRole("button", { name: "Save objective" }));

    expect(onSave).toHaveBeenCalledTimes(1);
    const saved = onSave.mock.calls[0][0];
    expect(saved.title).toBe("New goal");
    expect(saved.startDate).toBe("2026-10-05");
    expect(saved.endDate).toBe("2026-12-20");
    expect(saved.period).toBe("2026 Q4");

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test("starts existing key results collapsed with a detail summary and toggles expansion", () => {
    renderEditor(
      vi.fn(() => undefined),
      vi.fn(() => undefined),
      SAMPLE_OBJECTIVE,
    );

    const toggle = screen.getByRole("button", { name: "Expand key result 1" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(screen.getByText("Save for new running shoes")).toBeTruthy();
    expect(screen.getByText("64%")).toBeTruthy();
    expect(screen.getByText("0")).toBeTruthy();
    expect(screen.getByText("320")).toBeTruthy();
    expect(screen.getByText("500")).toBeTruthy();
    expect(screen.getByText("4/10")).toBeTruthy();
    expect(screen.queryByLabelText("Key result 1")).toBeNull();

    fireEvent.click(toggle);
    const collapseToggle = screen.getByRole("button", { name: "Collapse key result 1" });
    expect(collapseToggle.getAttribute("aria-expanded")).toBe("true");

    fireEvent.change(screen.getByLabelText("Key result 1"), {
      target: { value: "Save for marathon gear" },
    });
    fireEvent.change(screen.getByLabelText("Current"), { target: { value: "400" } });

    fireEvent.click(collapseToggle);
    expect(screen.getByText("Save for marathon gear")).toBeTruthy();
    expect(screen.getByText("80%")).toBeTruthy();
    expect(screen.getByText("400")).toBeTruthy();
  });

  test("saves a trimmed key result description and omits an empty one", () => {
    const onSave = vi.fn((_objective: Objective) => undefined);
    renderEditor(
      onSave,
      vi.fn(() => undefined),
      SAMPLE_OBJECTIVE,
    );

    fireEvent.click(screen.getByRole("button", { name: "Expand key result 1" }));
    fireEvent.change(screen.getByLabelText("Description"), {
      target: { value: "  Paid towards the shoes.  " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save objective" }));

    const saved = onSave.mock.calls[0][0];
    expect(saved.keyResults[0]?.description).toBe("Paid towards the shoes.");
  });

  test("leaves the description out when it is blank", () => {
    const onSave = vi.fn((_objective: Objective) => undefined);
    renderEditor(
      onSave,
      vi.fn(() => undefined),
      SAMPLE_OBJECTIVE,
    );

    fireEvent.click(screen.getByRole("button", { name: "Expand key result 1" }));
    fireEvent.change(screen.getByLabelText("Description"), {
      target: { value: "   " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save objective" }));

    const saved = onSave.mock.calls[0][0];
    expect("description" in (saved.keyResults[0] ?? {})).toBe(false);
  });

  test("saves an edited key result step", () => {
    const onSave = vi.fn((_objective: Objective) => undefined);
    renderEditor(
      onSave,
      vi.fn(() => undefined),
      SAMPLE_OBJECTIVE,
    );

    fireEvent.click(screen.getByRole("button", { name: "Expand key result 1" }));
    const increase = screen.getByRole("button", {
      name: "Increase Step for key result 1",
    });
    fireEvent.click(increase);
    fireEvent.click(increase);
    fireEvent.click(screen.getByRole("button", { name: "Save objective" }));

    const saved = onSave.mock.calls[0][0];
    expect(saved.keyResults[0].step).toBe(7);
  });

  test("expands newly added key results automatically", () => {
    renderEditor(
      vi.fn(() => undefined),
      vi.fn(() => undefined),
      SAMPLE_OBJECTIVE,
    );

    expect(screen.queryByLabelText("Key result 2")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Add key result" }));

    expect(screen.getByLabelText("Key result 2")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Collapse key result 2" }).getAttribute("aria-expanded"),
    ).toBe("true");
  });
});
