import { describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import {
  CURRENT_JOURNAL_SCHEMA_VERSION,
  createSampleState,
  type JournalEntry,
} from "@ilovecode33/okr-shared";
import { UIFoundation } from "@ilovecode33/ui";
import { DICTIONARIES } from "../../i18n";
import { JournalView } from "./JournalView";

describe("JournalView", () => {
  test("renders empty state and triggers new entry", () => {
    const onNewEntry = vi.fn();
    render(
      <UIFoundation dictionaries={DICTIONARIES}>
        <JournalView
          entries={[]}
          objectives={[]}
          onNewEntry={onNewEntry}
          onOpenEntry={vi.fn()}
          onDeleteEntry={vi.fn()}
        />
      </UIFoundation>,
    );

    expect(screen.getByText("No journal entries yet")).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: "New entry" })[0]);
    expect(onNewEntry).toHaveBeenCalledTimes(1);
  });

  test("filters entries by quarter period and shows year-week badges", () => {
    const sample = createSampleState();
    const objective = sample.objectives[0];

    const entries: JournalEntry[] = [
      {
        schemaVersion: CURRENT_JOURNAL_SCHEMA_VERSION,
        id: "j-1",
        date: "2026-12-06",
        title: "Q4 note",
        body: "Worked on Q4 goals.",
        links: [{ type: "objective", objectiveId: objective.id }],
        createdAt: "2026-12-06T09:00:00.000Z",
        updatedAt: "2026-12-06T09:00:00.000Z",
      },
      {
        schemaVersion: CURRENT_JOURNAL_SCHEMA_VERSION,
        id: "j-2",
        date: "2026-08-15",
        title: "Q3 note",
        body: "Worked on Q3 goals.",
        links: [],
        createdAt: "2026-08-15T09:00:00.000Z",
        updatedAt: "2026-08-15T09:00:00.000Z",
      },
    ];

    render(
      <UIFoundation dictionaries={DICTIONARIES}>
        <JournalView
          entries={entries}
          objectives={sample.objectives}
          onNewEntry={vi.fn()}
          onOpenEntry={vi.fn()}
          onDeleteEntry={vi.fn()}
        />
      </UIFoundation>,
    );

    expect(screen.getByText("Q4 note")).toBeInTheDocument();
    expect(screen.getByText("Q3 note")).toBeInTheDocument();
    expect(screen.getByText("2026-W49")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("combobox", { name: "Filter journal entries by period" }));
    fireEvent.click(screen.getByRole("option", { name: "2026 Q3" }));

    expect(screen.queryByText("Q4 note")).not.toBeInTheDocument();
    expect(screen.getByText("Q3 note")).toBeInTheDocument();
  });
});
