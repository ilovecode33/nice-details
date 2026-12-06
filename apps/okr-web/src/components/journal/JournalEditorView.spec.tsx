import { describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import {
  CURRENT_JOURNAL_SCHEMA_VERSION,
  createSampleState,
  type JournalEntry,
} from "@ilovecode33/okr-shared";
import { UIFoundation } from "@ilovecode33/ui";
import { DICTIONARIES } from "../../i18n";
import { JournalEditorView } from "./JournalEditorView";

describe("JournalEditorView", () => {
  test("inserts multiple inline O and KR references via the OKR link plugin and saves", () => {
    const sample = createSampleState();
    const objective = sample.objectives[0];
    const kr = objective.keyResults[0];
    const onSave = vi.fn();

    render(
      <UIFoundation dictionaries={DICTIONARIES}>
        <JournalEditorView entry={null} objectives={sample.objectives} onSave={onSave} />
      </UIFoundation>,
    );

    fireEvent.change(screen.getByLabelText("Title (optional)"), {
      target: { value: "Friday reflection" },
    });

    // Open the OKR link plugin picker and insert an Objective inline.
    fireEvent.click(screen.getByRole("button", { name: "Link OKR" }));
    fireEvent.click(screen.getByRole("button", { name: (name) => name.includes(objective.title) }));

    // Insert a Key Result inline as well.
    fireEvent.click(screen.getByRole("button", { name: "Link OKR" }));
    fireEvent.click(screen.getByRole("button", { name: (name) => name.includes(kr.title) }));

    fireEvent.click(screen.getByRole("button", { name: "Save entry" }));

    expect(onSave).toHaveBeenCalledTimes(1);
    const saved = onSave.mock.calls[0][0] as JournalEntry;
    expect(saved.schemaVersion).toBe(CURRENT_JOURNAL_SCHEMA_VERSION);
    expect(saved.title).toBe("Friday reflection");
    expect(saved.links).toEqual([
      { type: "objective", objectiveId: objective.id },
      { type: "keyResult", objectiveId: objective.id, keyResultId: kr.id },
    ]);
    expect(saved.content).toContain(`data-ref-id="${objective.id}"`);
    expect(saved.content).toContain(`data-ref-id="${objective.id}/${kr.id}"`);
  });

  test("re-opens an existing entry with initialHTML inline references without throwing", () => {
    const sample = createSampleState();
    const objective = sample.objectives[0];
    const existing: JournalEntry = {
      schemaVersion: CURRENT_JOURNAL_SCHEMA_VERSION,
      id: "j-existing",
      date: "2026-12-06",
      title: "Existing note",
      body: `Reviewing O: ${objective.title}`,
      content: `<p>Reviewing <span data-editor-ref="true" data-ref-kind="objective" data-ref-id="${objective.id}">Old title</span></p>`,
      links: [{ type: "objective", objectiveId: objective.id }],
      createdAt: "2026-12-06T09:00:00.000Z",
      updatedAt: "2026-12-06T09:00:00.000Z",
    };

    render(
      <UIFoundation dictionaries={DICTIONARIES}>
        <JournalEditorView entry={existing} objectives={sample.objectives} onSave={vi.fn()} />
      </UIFoundation>,
    );

    const textbox = screen.getByRole("textbox", { name: "Entry" });
    expect(textbox.textContent).toContain(`O: ${objective.title}`);
    const chip = textbox.querySelector('[data-editor-ref="true"]');
    expect(chip).not.toBeNull();
    expect(chip?.getAttribute("contenteditable")).toBe("false");
    expect(chip?.closest('[data-editor-ref-wrap="true"]')?.getAttribute("contenteditable")).toBe(
      "false",
    );
  });

  test("hides the Link OKR control when the okrLink feature switch is disabled", () => {
    const sample = createSampleState();
    render(
      <UIFoundation dictionaries={DICTIONARIES}>
        <JournalEditorView
          entry={null}
          objectives={sample.objectives}
          features={{ okrLink: false }}
          onSave={vi.fn()}
        />
      </UIFoundation>,
    );

    expect(screen.queryByRole("button", { name: "Link OKR" })).not.toBeInTheDocument();
  });

  test("renders newer-schema entries read-only with an update notice", () => {
    const sample = createSampleState();
    const futureEntry: JournalEntry = {
      schemaVersion: CURRENT_JOURNAL_SCHEMA_VERSION + 1,
      id: "j-future",
      date: "2026-12-06",
      title: "Future entry",
      body: "Written by a newer release",
      links: [],
      createdAt: "2026-12-06T09:00:00.000Z",
      updatedAt: "2026-12-06T09:00:00.000Z",
    };

    render(
      <UIFoundation dictionaries={DICTIONARIES}>
        <JournalEditorView entry={futureEntry} objectives={sample.objectives} onSave={vi.fn()} />
      </UIFoundation>,
    );

    expect(screen.getByText(/schema v2/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save entry" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Link OKR" })).not.toBeInTheDocument();
  });
});
