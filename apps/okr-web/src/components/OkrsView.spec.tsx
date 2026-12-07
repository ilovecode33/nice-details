import { describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { createSampleState } from "@ilovecode33/okr-shared";
import { UIFoundation } from "@ilovecode33/ui";
import { DICTIONARIES } from "../i18n";
import { OkrsView } from "./OkrsView";

describe("OkrsView", () => {
  test("distinguishes empty collection from empty period filter", () => {
    const onNewObjective = vi.fn();
    const { rerender } = render(
      <UIFoundation dictionaries={DICTIONARIES}>
        <OkrsView
          totalObjectives={0}
          visible={[]}
          periods={[]}
          period="all"
          sort="updated"
          onChangePeriod={vi.fn()}
          onChangeSort={vi.fn()}
          onNewObjective={onNewObjective}
          onEditObjective={vi.fn()}
          onDeleteObjective={vi.fn()}
          onUpdateKeyResult={vi.fn()}
        />
      </UIFoundation>,
    );

    expect(screen.getByText("No objectives yet")).toBeInTheDocument();

    rerender(
      <UIFoundation dictionaries={DICTIONARIES}>
        <OkrsView
          totalObjectives={2}
          visible={[]}
          periods={["2026-Q1"]}
          period="2026-Q1"
          sort="updated"
          onChangePeriod={vi.fn()}
          onChangeSort={vi.fn()}
          onNewObjective={onNewObjective}
          onEditObjective={vi.fn()}
          onDeleteObjective={vi.fn()}
          onUpdateKeyResult={vi.fn()}
        />
      </UIFoundation>,
    );

    expect(screen.getByText("No objectives in this period")).toBeInTheDocument();
  });

  test("renders objectives and dispatches filter, edit, delete, and reset callbacks", async () => {
    const sample = createSampleState();
    const onChangePeriod = vi.fn();
    const onChangeSort = vi.fn();
    const onEditObjective = vi.fn();
    const onDeleteObjective = vi.fn();
    const onResetSample = vi.fn();
    const onSmartImport = vi.fn();

    render(
      <UIFoundation dictionaries={DICTIONARIES}>
        <OkrsView
          totalObjectives={sample.objectives.length}
          visible={sample.objectives}
          periods={["2026-Q4"]}
          period="all"
          sort="updated"
          onChangePeriod={onChangePeriod}
          onChangeSort={onChangeSort}
          onNewObjective={vi.fn()}
          onSmartImport={onSmartImport}
          onEditObjective={onEditObjective}
          onDeleteObjective={onDeleteObjective}
          onUpdateKeyResult={vi.fn()}
          onResetSample={onResetSample}
        />
      </UIFoundation>,
    );

    expect(await screen.findByText(sample.objectives[0].title)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Smart import" }));
    expect(onSmartImport).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole("button", { name: `Edit ${sample.objectives[0].title}` }));
    expect(onEditObjective).toHaveBeenCalledWith(sample.objectives[0]);

    fireEvent.click(screen.getByRole("button", { name: `Delete ${sample.objectives[0].title}` }));
    expect(onDeleteObjective).toHaveBeenCalledWith(sample.objectives[0]);

    fireEvent.click(screen.getByRole("button", { name: "Reset sample data" }));
    expect(onResetSample).toHaveBeenCalledOnce();
  });
});
