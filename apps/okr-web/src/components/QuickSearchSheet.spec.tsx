import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createSampleState, type JournalEntry } from "@ilovecode33/okr-shared";
import { UIFoundation } from "@ilovecode33/ui";
import { DICTIONARIES } from "../i18n";
import { QuickSearchSheet } from "./QuickSearchSheet";

afterEach(cleanup);

const JOURNAL: JournalEntry = {
  schemaVersion: 1,
  id: "j-1",
  date: "2026-12-06",
  title: "Weekly reflection",
  body: "Hit marathon training milestone",
  links: [],
  createdAt: "2026-12-06T00:00:00.000Z",
  updatedAt: "2026-12-06T00:00:00.000Z",
};

describe("QuickSearchSheet", () => {
  test("filters across objectives, key results, and journals and supports keyboard selection", () => {
    const sample = createSampleState();
    const onSelectObjective = vi.fn();
    const onSelectJournal = vi.fn();
    const onClose = vi.fn();

    render(
      <UIFoundation dictionaries={DICTIONARIES}>
        <QuickSearchSheet
          objectives={sample.objectives}
          journals={[JOURNAL]}
          onSelectObjective={onSelectObjective}
          onSelectJournal={onSelectJournal}
          onClose={onClose}
        />
      </UIFoundation>,
    );

    const input = screen.getByRole("searchbox", { name: "Search workspace" });
    fireEvent.change(input, { target: { value: "Weekly reflection" } });
    expect(screen.getByText("Weekly reflection")).toBeInTheDocument();

    fireEvent.keyDown(input, { key: "Enter" });
    expect(onSelectJournal).toHaveBeenCalledWith(JOURNAL);
    expect(onClose).toHaveBeenCalledOnce();

    fireEvent.change(input, { target: { value: "running shoes" } });
    expect(screen.getByText("Save for new running shoes ($)")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Save for new running shoes ($)"));
    expect(onSelectObjective).toHaveBeenCalledWith(sample.objectives[0]);
  });
});
