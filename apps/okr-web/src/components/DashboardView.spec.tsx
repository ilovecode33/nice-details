import { describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { createSampleState } from "@ilovecode33/okr-shared";
import { UIFoundation } from "@ilovecode33/ui";
import { DICTIONARIES } from "../i18n";
import { DashboardView } from "./DashboardView";

describe("DashboardView", () => {
  test("renders summary stats and empty focus message when nothing is active", () => {
    const onViewAllOkrs = vi.fn();
    render(
      <UIFoundation dictionaries={DICTIONARIES}>
        <DashboardView
          objectiveCount={2}
          progress={55}
          completedKrs={3}
          focus={[]}
          onViewAllOkrs={onViewAllOkrs}
          onEditObjective={vi.fn()}
        />
      </UIFoundation>,
    );

    expect(screen.getAllByText("55%").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("No objective is active right now.")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Copy active OKRs for AI optimization suggestions" }),
    ).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "View all objectives" }));
    expect(onViewAllOkrs).toHaveBeenCalledOnce();
  });

  test("renders singular/plural days left and forwards edit, copy-for-AI, and smart-import actions", () => {
    const [first, second] = createSampleState().objectives;
    const onEditObjective = vi.fn();
    const onCopyActiveOkrs = vi.fn();
    const onSmartImport = vi.fn();

    render(
      <UIFoundation dictionaries={DICTIONARIES}>
        <DashboardView
          objectiveCount={2}
          progress={40}
          completedKrs={1}
          focus={[
            { objective: first, timing: { status: "active", percent: 90, daysLeft: 1 } },
            { objective: second, timing: { status: "active", percent: 50, daysLeft: 12 } },
          ]}
          onViewAllOkrs={vi.fn()}
          onEditObjective={onEditObjective}
          onCopyActiveOkrs={onCopyActiveOkrs}
          onSmartImport={onSmartImport}
        />
      </UIFoundation>,
    );

    expect(screen.getByText("1 day left")).toBeInTheDocument();
    expect(screen.getByText("12 days left")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: `Edit ${first.title}` }));
    expect(onEditObjective).toHaveBeenCalledWith(first);

    fireEvent.click(
      screen.getByRole("button", { name: "Copy active OKRs for AI optimization suggestions" }),
    );
    expect(onCopyActiveOkrs).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole("button", { name: "Smart import OKR changes from AI JSON" }));
    expect(onSmartImport).toHaveBeenCalledOnce();
  });
});
