import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createSampleState, type OKRState } from "@ilovecode33/okr-shared";
import { UIFoundation } from "@ilovecode33/ui";
import { DICTIONARIES } from "../i18n";
import { QuarterReviewSheet } from "./QuarterReviewSheet";

afterEach(cleanup);

describe("QuarterReviewSheet", () => {
  test("scores a quarter, saves reflection journal, and rolls incomplete objectives forward", () => {
    const state = createSampleState();
    const onApply = vi.fn();
    render(
      <UIFoundation dictionaries={DICTIONARIES}>
        <QuarterReviewSheet
          state={state}
          initialPeriod="2026 Q4"
          onApply={onApply}
          onClose={vi.fn()}
        />
      </UIFoundation>,
    );

    expect(screen.getByText(/Carry incomplete objectives into 2027 Q1/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Quarter reflection"), {
      target: { value: "Solid Q4 progress." },
    });

    fireEvent.click(screen.getByRole("button", { name: "Finish review" }));
    expect(onApply).toHaveBeenCalledOnce();
    const nextState = onApply.mock.calls[0]?.[0] as OKRState;
    expect(nextState.objectives.length).toBeGreaterThan(state.objectives.length);
    expect(nextState.objectives.some((o) => o.period === "2027 Q1")).toBe(true);
    expect(nextState.journals).toHaveLength(1);
    expect(nextState.journals?.[0]?.body).toBe("Solid Q4 progress.");
  });
});
