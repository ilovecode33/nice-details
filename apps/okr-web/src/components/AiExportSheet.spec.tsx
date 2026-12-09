import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { addMonths, todayIso, type JournalEntry, type Objective } from "@ilovecode33/okr-shared";
import { UIFoundation } from "@ilovecode33/ui";
import { DICTIONARIES } from "../i18n";
import { AiExportSheet } from "./AiExportSheet";

afterEach(cleanup);

function makeActiveObjective(): Objective {
  const today = todayIso();
  return {
    id: "obj-1",
    title: "Ship mobile experience",
    note: "",
    period: "2026 Q4",
    startDate: addMonths(today, -1),
    endDate: addMonths(today, 1),
    keyResults: [],
    createdAt: "2026-10-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
  };
}

describe("AiExportSheet", () => {
  test("reports active objective and linked journal counts and forwards chosen mode/window", () => {
    const onCopy = vi.fn();
    const journals: JournalEntry[] = [
      {
        schemaVersion: 1,
        id: "j-1",
        date: todayIso(),
        title: "Progress note",
        body: "Good week",
        links: [{ type: "objective", objectiveId: "obj-1" }],
        createdAt: "2026-12-01T00:00:00.000Z",
        updatedAt: "2026-12-01T00:00:00.000Z",
      },
    ];

    render(
      <UIFoundation dictionaries={DICTIONARIES}>
        <AiExportSheet
          objectives={[makeActiveObjective()]}
          journals={journals}
          onCopy={onCopy}
          onClose={vi.fn()}
        />
      </UIFoundation>,
    );

    expect(screen.getByText("1 active objectives · 1 linked journal notes")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Copy prompt" }));
    expect(onCopy).toHaveBeenCalledWith({ mode: "weekly_review", journalDays: 14 });
  });

  test("disables copy when no objectives are active until switched to quarter planning", () => {
    const onCopy = vi.fn();
    render(
      <UIFoundation dictionaries={DICTIONARIES}>
        <AiExportSheet objectives={[]} journals={[]} onCopy={onCopy} onClose={vi.fn()} />
      </UIFoundation>,
    );

    expect(screen.getByRole("button", { name: "Copy prompt" })).toBeDisabled();
    fireEvent.click(screen.getByRole("combobox", { name: "Prompt mode" }));
    fireEvent.click(screen.getByText("Quarter planning"));
    expect(screen.getByRole("button", { name: "Copy prompt" })).not.toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "Copy prompt" }));
    expect(onCopy).toHaveBeenCalledWith({ mode: "quarter_planning", journalDays: 14 });
  });
});
