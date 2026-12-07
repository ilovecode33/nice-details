import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { UIFoundation } from "@ilovecode33/ui";
import { DICTIONARIES } from "../i18n";
import type { useOkrStore } from "../useOkrStore";
import { AppOverlays } from "./AppOverlays";

afterEach(cleanup);

describe("AppOverlays", () => {
  test("renders confirmation dialog and invokes confirm action", () => {
    const onConfirm = vi.fn();
    const onCloseConfirmation = vi.fn();
    const fakeStore = { state: null } as unknown as ReturnType<typeof useOkrStore>;
    const fakeToast = {
      toast: null,
      visible: false,
      show: vi.fn(),
      dismiss: vi.fn(),
      handleExited: vi.fn(),
    };

    render(
      <UIFoundation dictionaries={DICTIONARIES}>
        <AppOverlays
          store={fakeStore}
          syncOpen={false}
          syncLink=""
          onCloseSync={vi.fn()}
          onDisconnectSync={vi.fn()}
          onSyncStatusChange={vi.fn()}
          editing={undefined}
          onSaveObjective={vi.fn()}
          onCloseEditor={vi.fn()}
          smartImportOpen={false}
          onConfirmSmartImport={vi.fn()}
          onCloseSmartImport={vi.fn()}
          toast={fakeToast}
          confirmation={{
            title: "Reset workspace?",
            message: "All local data will be replaced.",
            confirmLabel: "Reset",
            onConfirm,
          }}
          onCloseConfirmation={onCloseConfirmation}
        />
      </UIFoundation>,
    );

    expect(screen.getByRole("dialog", { name: "Reset workspace?" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCloseConfirmation).toHaveBeenCalledTimes(1);
  });
});
