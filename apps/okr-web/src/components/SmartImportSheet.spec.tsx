import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { OKRState } from "@ilovecode33/okr-shared";
import { UIFoundation } from "@ilovecode33/ui";
import { DICTIONARIES } from "../i18n";
import { SmartImportSheet } from "./SmartImportSheet";

afterEach(cleanup);

const SAMPLE_STATE: OKRState = {
  version: 2,
  objectives: [
    {
      id: "obj-1",
      title: "Ship mobile experience",
      note: "Initial note",
      period: "2026 Q4",
      startDate: "2026-10-01",
      endDate: "2026-12-31",
      keyResults: [
        {
          id: "kr-1",
          title: "Core screens ready",
          start: 0,
          target: 10,
          current: 6,
          weight: 5,
        },
        {
          id: "kr-2",
          title: "Legacy check",
          start: 0,
          target: 5,
          current: 2,
          weight: 3,
        },
      ],
      createdAt: "2026-10-01T00:00:00.000Z",
      updatedAt: "2026-11-01T00:00:00.000Z",
    },
    {
      id: "obj-2",
      title: "Archive old docs",
      note: "",
      period: "2026 Q4",
      startDate: "2026-10-01",
      endDate: "2026-12-31",
      keyResults: [],
      createdAt: "2026-10-01T00:00:00.000Z",
      updatedAt: "2026-11-01T00:00:00.000Z",
    },
  ],
};

function renderSheet(onConfirm = vi.fn(), onClose = vi.fn()) {
  return {
    onConfirm,
    onClose,
    ...render(
      <UIFoundation dictionaries={DICTIONARIES}>
        <SmartImportSheet state={SAMPLE_STATE} onConfirm={onConfirm} onClose={onClose} />
      </UIFoundation>,
    ),
  };
}

describe("SmartImportSheet", () => {
  test("validates pasted text and clears errors when edited", () => {
    renderSheet();

    const previewBtn = screen.getByRole("button", { name: "Preview changes" });
    expect(previewBtn).toBeDisabled();

    const textarea = screen.getByLabelText("AI JSON text");
    fireEvent.change(textarea, { target: { value: "not valid json" } });
    expect(previewBtn).not.toBeDisabled();

    fireEvent.click(previewBtn);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Could not find valid JSON in the pasted text.",
    );

    fireEvent.change(textarea, {
      target: {
        value: JSON.stringify({
          operations: [
            { action: "update", id: "unknown-1", title: "X" },
            { action: "delete", id: "unknown-2" },
          ],
        }),
      },
    });
    expect(screen.queryByRole("alert")).toBeNull();

    fireEvent.click(previewBtn);
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("unknown-1");
    expect(alert).toHaveTextContent("unknown-2");
  });

  test("previews create, update, and delete changes before confirming", () => {
    const { onConfirm } = renderSheet();

    const json = JSON.stringify({
      operations: [
        {
          action: "create",
          title: "Improve onboarding",
          startDate: "2026-12-01",
          endDate: "2027-02-28",
          keyResults: [{ title: "Activation rate (%)", start: 0, target: 80, current: 20 }],
        },
        {
          action: "update",
          id: "obj-1",
          title: "Ship polished mobile app",
          keyResults: [
            { action: "update", id: "kr-1", target: 12, current: 8 },
            { action: "delete", id: "kr-2" },
            { action: "add", title: "Crash-free rate (%)", target: 99, current: 95 },
          ],
        },
        { action: "delete", id: "obj-2" },
      ],
    });

    fireEvent.change(screen.getByLabelText("AI JSON text"), {
      target: { value: `Suggested edits:\n\`\`\`json\n${json}\n\`\`\`` },
    });
    fireEvent.click(screen.getByRole("button", { name: "Preview changes" }));

    // Preview box renders summary badges, delete warning, and individual diffs.
    expect(screen.getByText("1 added")).toBeInTheDocument();
    expect(screen.getByText("1 modified")).toBeInTheDocument();
    expect(screen.getByText("1 deleted")).toBeInTheDocument();
    expect(screen.getByRole("note")).toHaveTextContent("deletes existing items");
    expect(screen.getByText("Improve onboarding")).toBeInTheDocument();
    expect(screen.getAllByText("Ship polished mobile app").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Archive old docs")).toBeInTheDocument();
    expect(screen.getByText("Crash-free rate (%)")).toBeInTheDocument();
    expect(screen.getByText("Legacy check")).toBeInTheDocument();

    // User can go back to edit text without losing their input.
    fireEvent.click(screen.getByRole("button", { name: "Edit text" }));
    expect(screen.getByLabelText("AI JSON text")).toHaveValue(
      `Suggested edits:\n\`\`\`json\n${json}\n\`\`\``,
    );

    // Re-preview and confirm.
    fireEvent.click(screen.getByRole("button", { name: "Preview changes" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm import" }));

    expect(onConfirm).toHaveBeenCalledOnce();
    const nextState = onConfirm.mock.calls[0]?.[0] as OKRState;
    expect(nextState.objectives.map((o) => o.title)).toEqual([
      "Ship polished mobile app",
      "Improve onboarding",
    ]);
    expect(nextState.deleted?.objectives?.["obj-2"]).toBeTruthy();
    expect(nextState.deleted?.keyResults?.["obj-1/kr-2"]).toBeTruthy();
  });

  test("lets the user uncheck specific changes before confirming", () => {
    const { onConfirm } = renderSheet();

    const json = JSON.stringify({
      operations: [
        { action: "create", title: "Keep this new objective" },
        { action: "delete", id: "obj-2" },
      ],
    });

    fireEvent.change(screen.getByLabelText("AI JSON text"), { target: { value: json } });
    fireEvent.click(screen.getByRole("button", { name: "Preview changes" }));

    // Uncheck the delete operation so obj-2 is preserved.
    fireEvent.click(screen.getByRole("checkbox", { name: "Include change: Archive old docs" }));
    expect(screen.queryByRole("note")).toBeNull();
    expect(screen.getByText("1 of 2 selected")).toBeInTheDocument();

    // Select all restores both items, then clicking it again unselects all and disables Confirm import.
    const selectAll = screen.getByRole("checkbox", { name: "Select all" });
    fireEvent.click(selectAll);
    expect(screen.getByText("2 of 2 selected")).toBeInTheDocument();
    fireEvent.click(selectAll);
    expect(screen.getByRole("button", { name: "Confirm import" })).toBeDisabled();

    // Select only the create operation and confirm.
    fireEvent.click(
      screen.getByRole("checkbox", { name: "Include change: Keep this new objective" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Confirm import" }));

    expect(onConfirm).toHaveBeenCalledOnce();
    const nextState = onConfirm.mock.calls[0]?.[0] as OKRState;
    expect(nextState.objectives.some((o) => o.id === "obj-2")).toBe(true);
    expect(nextState.objectives.some((o) => o.title === "Keep this new objective")).toBe(true);
  });
});
