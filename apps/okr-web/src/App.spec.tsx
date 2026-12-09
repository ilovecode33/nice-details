import { describe, expect, test, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import {
  PRIVACY_POLICY_VERSION,
  acceptPrivacy,
  addMonths,
  createSampleState,
  todayIso,
  type OKRState,
  type StoredView,
} from "@ilovecode33/okr-shared";
import { UIFoundation } from "@ilovecode33/ui";
import { App } from "./App";
import { DICTIONARIES } from "./i18n";
import type { OkrStorage } from "./storage";

function createTestStorage(): OkrStorage {
  return {
    load: async () => createSampleState(),
    save: async () => {},
    loadView: async () => null,
    saveView: async () => {},
    loadSyncRoom: async () => null,
    saveSyncRoom: async () => {},
    clearSyncRoom: async () => {},
    loadDeviceName: async () => null,
    saveDeviceName: async () => {},
    // Tests exercise the app itself; onboarding is covered separately.
    loadOnboarding: async () => ({ status: "ok", value: acceptPrivacy() }),
    saveOnboarding: async () => {},
    close: () => {},
    destroy: async () => {},
  };
}

function renderApp(storage: OkrStorage = createTestStorage()) {
  return render(
    <UIFoundation dictionaries={DICTIONARIES}>
      <App storage={storage} />
    </UIFoundation>,
  );
}

async function openPage(name: "Dashboard" | "OKRs" | "Settings") {
  fireEvent.click(await screen.findByRole("button", { name }));
}

/** A state with one objective whose window contains today. */
function activeState(): OKRState {
  const today = todayIso();
  return {
    version: 2,
    objectives: [
      {
        id: "active",
        title: "Ship the mobile layout",
        note: "",
        period: "2026 Q4",
        startDate: addMonths(today, -1),
        endDate: addMonths(today, 1),
        keyResults: [
          {
            id: "kr",
            title: "Screens",
            start: 0,
            target: 10,
            current: 5,
            weight: 5,
          },
        ],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ],
  };
}

describe("App", () => {
  test("renders the dashboard with summary and primary navigation", async () => {
    renderApp();

    expect(screen.getByRole("heading", { level: 1, name: "My OKRs" })).toBeTruthy();
    expect(await screen.findByText("Current focus")).toBeTruthy();
    expect(screen.getByText("Objectives")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Dashboard" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "OKRs" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Settings" })).toBeTruthy();
    // The list actions live on the OKR page; the sync chip floats with the dock.
    expect(screen.queryByRole("button", { name: "New objective" })).toBeNull();
    expect(screen.getByRole("button", { name: /^Sync/ })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Expand navigation/ })).toBeNull();
    // Sample-data reset is a development-only convenience.
    expect(screen.queryByRole("button", { name: "Reset sample data" })).toBeNull();
  });

  test("shows the shared profile name in the dashboard title", async () => {
    const sample = createSampleState();
    renderApp({
      ...createTestStorage(),
      load: async () => ({
        ...sample,
        profile: { name: "Ada", updatedAt: "2026-11-28T00:00:00.000Z" },
      }),
    });

    expect(await screen.findByRole("heading", { level: 1, name: "Ada's OKRs" })).toBeTruthy();
    // The document title follows in an effect, so give it a commit to land.
    await waitFor(() => {
      expect(document.title).toBe("Ada's OKRs");
    });
  });

  test("saves the shared user name from settings and updates the title", async () => {
    const save = vi.fn(async (next: OKRState) => {
      void next;
    });
    renderApp({ ...createTestStorage(), save });
    await screen.findByText("Current focus");
    await openPage("Settings");

    fireEvent.change(screen.getByRole("textbox", { name: "Your name" }), {
      target: { value: "Grace" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => {
      const saved = save.mock.calls.at(-1)?.[0] as OKRState | undefined;
      expect(saved?.profile?.name).toBe("Grace");
    });

    await openPage("Dashboard");
    expect(await screen.findByRole("heading", { level: 1, name: "Grace's OKRs" })).toBeTruthy();
  });

  test("confirms saving a key result with a toast", async () => {
    renderApp({ ...createTestStorage(), load: async () => activeState() });
    await screen.findByText("Current focus");
    await openPage("OKRs");

    fireEvent.click(await screen.findByRole("button", { name: "Increase Screens value" }));
    fireEvent.click(await screen.findByRole("button", { name: "Save" }));

    expect((await screen.findByRole("status")).textContent).toContain("Progress saved");
  });

  test("counts identical saves in the same toast", async () => {
    renderApp({ ...createTestStorage(), load: async () => activeState() });
    await screen.findByText("Current focus");
    await openPage("OKRs");

    const increase = await screen.findByRole("button", {
      name: "Increase Screens value",
    });
    fireEvent.click(increase);
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    fireEvent.click(screen.getByRole("button", { name: "Decrease Screens value" }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    const toast = await screen.findByRole("status");
    expect(toast.textContent).toContain("Progress saved × 2");
  });

  test("edits a key result description in the editor and shows it on the row", async () => {
    renderApp({ ...createTestStorage(), load: async () => activeState() });
    await screen.findByText("Current focus");
    await openPage("OKRs");

    fireEvent.click(await screen.findByRole("button", { name: "Edit Ship the mobile layout" }));
    fireEvent.click(await screen.findByRole("button", { name: "Expand key result 1" }));
    fireEvent.change(screen.getByLabelText("Description"), {
      target: { value: "Screens that pass the layout review." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save objective" }));

    expect(await screen.findByText("Screens that pass the layout review.")).toBeTruthy();
  });

  test("confirms saving an objective with a toast", async () => {
    renderApp();
    await screen.findByText("Current focus");
    await openPage("OKRs");

    fireEvent.click(await screen.findByRole("button", { name: "New objective" }));
    fireEvent.change(await screen.findByRole("textbox", { name: "Title" }), {
      target: { value: "Read more books" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save objective" }));

    expect((await screen.findByRole("status")).textContent).toContain("Objective saved");
  });

  test("lets the toast be dismissed before it times out", async () => {
    renderApp({ ...createTestStorage(), load: async () => activeState() });
    await screen.findByText("Current focus");
    await openPage("OKRs");

    fireEvent.click(await screen.findByRole("button", { name: "Increase Screens value" }));
    fireEvent.click(await screen.findByRole("button", { name: "Save" }));
    // The list's Suspense fallback is also a status, so match the toast by text.
    const toast = (await screen.findByText("Progress saved")).closest('[role="status"]');
    expect(toast).not.toBeNull();
    fireEvent.click(within(toast as HTMLElement).getByRole("button", { name: "Close" }));

    // The leave animation falls back to a 300 ms timer; give the loop real time
    // instead of polling, because Bun's waitFor does not see timer-driven updates.
    await new Promise((resolve) => setTimeout(resolve, 500));
    expect((toast as HTMLElement).isConnected).toBe(false);
    expect(screen.queryByText("Progress saved")).toBeNull();
  });

  test("shows active objectives on the dashboard", async () => {
    renderApp({
      ...createTestStorage(),
      load: async () => activeState(),
    });

    expect(await screen.findByText("Ship the mobile layout")).toBeTruthy();
    expect(
      screen
        .getByRole("progressbar", {
          name: "Ship the mobile layout progress",
        })
        .getAttribute("aria-valuenow"),
    ).toBe("50");
  });

  test("shows every active objective in current focus, soonest first", async () => {
    const base = activeState();
    const today = todayIso();
    const state: OKRState = {
      ...base,
      objectives: Array.from({ length: 5 }, (_, index) => ({
        ...base.objectives[0],
        id: `active-${index + 1}`,
        title: `Active objective ${index + 1}`,
        endDate: addMonths(today, index + 1),
      })),
    };
    renderApp({ ...createTestStorage(), load: async () => state });

    const focus = await screen.findByRole("region", { name: "Current focus" });
    for (let index = 1; index <= 5; index += 1) {
      expect(within(focus).getByText(`Active objective ${index}`)).toBeTruthy();
    }
    // The objective with the fewest days left comes first.
    const text = focus.textContent ?? "";
    expect(text.indexOf("Active objective 1")).toBeLessThan(text.indexOf("Active objective 2"));
    expect(text.indexOf("Active objective 2")).toBeLessThan(text.indexOf("Active objective 5"));
  });

  test("opens the OKR list from the dashboard", async () => {
    renderApp();
    await screen.findByText("Current focus");

    fireEvent.click(screen.getByRole("button", { name: "View all objectives" }));

    expect(await screen.findByRole("heading", { level: 1, name: "OKRs" })).toBeTruthy();
    expect(await screen.findByRole("button", { name: "New objective" })).toBeTruthy();
  });

  test("shows appearance, language, and install in settings", async () => {
    renderApp();
    await screen.findByText("Current focus");
    await openPage("Settings");

    expect(await screen.findByRole("heading", { level: 1, name: "Settings" })).toBeTruthy();
    expect(screen.getByRole("group", { name: "Appearance" })).toBeTruthy();
    expect(screen.getByRole("combobox", { name: "Accent color" })).toBeTruthy();
    expect(screen.getByRole("combobox", { name: "Language" })).toBeTruthy();
    expect(screen.getByRole("button", { name: /^Sync/ })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 2, name: "Preferences" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 2, name: "Install" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 2, name: "Documents" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 2, name: "Backup" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Export backup" })).toBeTruthy();
    expect(screen.getByText("Version")).toBeTruthy();
    expect(
      screen.getByText("Updates are checked automatically. You choose when to install."),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Check for updates" })).toBeNull();
  });

  test("offers the browser install prompt when the event fires", async () => {
    renderApp();
    await screen.findByText("Current focus");

    const prompt = vi.fn(async () => {});
    const event = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
      prompt,
      userChoice: Promise.resolve({ outcome: "accepted", platform: "web" }),
    });
    act(() => {
      window.dispatchEvent(event);
    });

    await openPage("Settings");
    fireEvent.click(await screen.findByRole("button", { name: "Add to Home Screen" }));

    await waitFor(() => {
      expect(prompt).toHaveBeenCalledTimes(1);
    });
  });

  test("restores the saved period and sort filters on the OKR list", async () => {
    const saveView = vi.fn(async (_view: StoredView) => undefined);
    const view: StoredView = { period: "2026 Q3", sort: "title" };
    renderApp({
      ...createTestStorage(),
      loadView: async () => view,
      saveView,
    });

    await openPage("OKRs");

    // The saved period filters out the Q4 objectives.
    expect(await screen.findByText("Make mornings calmer")).toBeTruthy();
    expect(screen.queryByText("Build a consistent running habit")).toBeNull();
    await waitFor(() => {
      expect(screen.getByRole("combobox", { name: "Filter by period" }).textContent).toContain(
        "2026 Q3",
      );
      expect(screen.getByRole("combobox", { name: "Sort objectives" }).textContent).toContain(
        "Title",
      );
    });

    fireEvent.click(screen.getByRole("combobox", { name: "Sort objectives" }));
    fireEvent.click(screen.getByText("Progress"));
    await waitFor(() => {
      expect(saveView).toHaveBeenCalledWith({
        period: "2026 Q3",
        sort: "progress",
      });
    });
  });

  test("keeps a spanning objective under every quarter it covers", async () => {
    const spanning = {
      id: "spanning",
      title: "Across the new year",
      note: "",
      period: "2026 Q4",
      startDate: "2026-11-28",
      endDate: "2027-01-28",
      keyResults: [],
      createdAt: "2026-11-01T00:00:00.000Z",
      updatedAt: "2026-11-20T00:00:00.000Z",
    };
    renderApp({
      ...createTestStorage(),
      load: async () => ({ version: 2, objectives: [spanning] }),
      loadView: async () => ({ period: "2027 Q1", sort: "updated" }),
    });

    await openPage("OKRs");

    expect(await screen.findByText("Across the new year")).toBeTruthy();
    await waitFor(() => {
      expect(screen.getByRole("combobox", { name: "Filter by period" }).textContent).toContain(
        "2027 Q1",
      );
    });
  });

  test("shows the first-run welcome + privacy screen when no consent is stored", async () => {
    const saveOnboarding = vi.fn(async () => {});
    renderApp({
      ...createTestStorage(),
      loadOnboarding: async () => ({ status: "none" }),
      saveOnboarding,
    });

    expect(
      await screen.findByRole("heading", { level: 1, name: "Welcome to My OKRs" }),
    ).toBeTruthy();
    // The main app is not shown until consent is given.
    expect(screen.queryByRole("button", { name: "Dashboard" })).toBeNull();

    fireEvent.click(
      screen.getByRole("checkbox", { name: "I have read and agree to the Privacy Policy." }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Get started" }));

    await waitFor(() => {
      expect(saveOnboarding).toHaveBeenCalledWith(
        expect.objectContaining({ privacyVersion: PRIVACY_POLICY_VERSION }),
      );
    });
    // App shell appears once onboarding is accepted.
    expect(await screen.findByRole("button", { name: "Dashboard" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Welcome to My OKRs" })).toBeNull();
  });

  test("settings exposes privacy, help, and open source subpages", async () => {
    renderApp();
    await screen.findByText("Current focus");
    await openPage("Settings");

    // Privacy policy
    fireEvent.click(await screen.findByRole("button", { name: "Read privacy policy" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Privacy Policy" })).toBeTruthy();
    expect(screen.getByText("How your data is handled, in brief.")).toBeTruthy();
    expect(screen.queryByRole("heading", { level: 1, name: "Settings" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Back" }));

    // Help
    fireEvent.click(await screen.findByRole("button", { name: "Open help" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Help" })).toBeTruthy();
    expect(screen.getAllByText("A quick guide to My OKRs.").length).toBeGreaterThan(0);
    await waitFor(() =>
      expect(screen.getByLabelText("Help").textContent).toContain("What an OKR is"),
    );
    fireEvent.click(screen.getByRole("button", { name: "Back" }));

    // Open source thanks
    fireEvent.click(await screen.findByRole("button", { name: "View open source thanks" }));
    expect(
      await screen.findByRole("heading", { level: 1, name: "Open source thanks" }),
    ).toBeTruthy();
    await waitFor(() =>
      expect(screen.getByLabelText("Open source thanks").textContent).toContain("MIT"),
    );
  });

  test("falls back to all periods when the saved quarter is gone", async () => {
    renderApp({
      ...createTestStorage(),
      loadView: async () => ({ period: "2019 Q1", sort: "updated" }),
    });

    await openPage("OKRs");

    expect(await screen.findByText("Build a consistent running habit")).toBeTruthy();
    await waitFor(() => {
      expect(screen.getByRole("combobox", { name: "Filter by period" }).textContent).toContain(
        "All periods",
      );
    });
  });

  test("copies active OKRs as an AI prompt via the export sheet and reports clipboard errors", async () => {
    const originalClipboard = navigator.clipboard;
    const writeText = vi
      .fn()
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error("no"));
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    try {
      renderApp({
        ...createTestStorage(),
        load: async () => activeState(),
      });

      const copyButton = await screen.findByRole("button", {
        name: "Copy active OKRs for AI optimization suggestions",
      });
      fireEvent.click(copyButton);
      fireEvent.click(await screen.findByRole("button", { name: "Copy prompt" }));

      expect(await screen.findByText("Active OKRs copied")).toBeTruthy();
      expect(writeText.mock.calls[0]?.[0]).toContain("Ship the mobile layout");
      expect(writeText.mock.calls[0]?.[0]).toContain("`active`");
      expect(writeText.mock.calls[0]?.[0]).toContain("`kr`");
      expect(writeText.mock.calls[0]?.[0]).toContain("```json");

      fireEvent.click(copyButton);
      fireEvent.click(await screen.findByRole("button", { name: "Copy prompt" }));
      expect(await screen.findByText("Couldn't copy to clipboard.")).toBeTruthy();
    } finally {
      Object.defineProperty(navigator, "clipboard", {
        value: originalClipboard,
        configurable: true,
      });
    }
  });

  test("smart imports AI JSON after preview, supports undo, and records version history", async () => {
    const save = vi.fn(async (next: OKRState) => {
      void next;
    });
    const saveHistory = vi.fn(async () => {});
    renderApp({
      ...createTestStorage(),
      load: async () => activeState(),
      save,
      loadHistory: async () => [],
      saveHistory,
    });

    const importButton = await screen.findByRole("button", {
      name: "Smart import OKR changes from AI JSON",
    });
    fireEvent.click(importButton);

    const textarea = await screen.findByLabelText("AI JSON text");
    fireEvent.change(textarea, {
      target: {
        value: JSON.stringify({
          operations: [
            {
              action: "update",
              id: "active",
              title: "Ship the mobile layout v2",
              keyResults: [{ action: "update", id: "kr", current: 8 }],
            },
            {
              action: "create",
              title: "Add smart import",
              startDate: addMonths(todayIso(), -1),
              endDate: addMonths(todayIso(), 1),
            },
          ],
        }),
      },
    });

    fireEvent.click(screen.getByRole("button", { name: "Preview changes" }));
    expect(await screen.findByText("Changes to apply")).toBeTruthy();
    expect(screen.getAllByText("Ship the mobile layout v2").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Add smart import")).toBeTruthy();
    expect(save).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Confirm import" }));
    expect(await screen.findByText("Smart import applied")).toBeTruthy();
    await waitFor(() => {
      expect(save).toHaveBeenCalled();
      expect(saveHistory).toHaveBeenCalled();
    });
    expect(screen.getByText("Ship the mobile layout v2")).toBeTruthy();
    expect(screen.getByText("Add smart import")).toBeTruthy();

    // Undo button in the toast restores the pre-import state.
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(await screen.findByText("Smart import undone")).toBeTruthy();
    expect(await screen.findByText("Ship the mobile layout")).toBeTruthy();
    expect(screen.queryByText("Add smart import")).toBeNull();
  });

  test("opens global quick search via shortcut and jumps to matching journal or objective", async () => {
    const base = activeState();
    renderApp({
      ...createTestStorage(),
      load: async () => ({
        ...base,
        journals: [
          {
            schemaVersion: 1,
            id: "j-1",
            date: todayIso(),
            title: "Sprint retrospective",
            body: "Good pace",
            links: [{ type: "objective", objectiveId: "active" }],
            createdAt: "2026-11-20T00:00:00.000Z",
            updatedAt: "2026-11-20T00:00:00.000Z",
          },
        ],
      }),
    });

    await screen.findByText("Current focus");
    fireEvent.keyDown(window, { key: "k", metaKey: true });

    const input = await screen.findByRole("searchbox", { name: "Search workspace" });
    fireEvent.change(input, { target: { value: "retrospective" } });
    fireEvent.click(await screen.findByRole("option", { name: /Sprint retrospective/ }));

    expect(await screen.findByRole("button", { name: "Back" })).toBeTruthy();
  });

  test("supports quarter review rollover and automatic snapshot restore in settings", async () => {
    const saveHistory = vi.fn(async () => {});
    renderApp({
      ...createTestStorage(),
      load: async () => activeState(),
      loadHistory: async () => [],
      saveHistory,
    });

    await screen.findByText("Current focus");
    await openPage("OKRs");

    fireEvent.click(await screen.findByRole("button", { name: "Quarter review" }));
    expect(await screen.findByRole("dialog", { name: "Quarter review & rollover" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Finish review" }));
    expect(await screen.findByText("Quarter review completed")).toBeTruthy();

    await openPage("Settings");
    expect(await screen.findByRole("heading", { level: 2, name: "Version history" })).toBeTruthy();
    // Quarter review automatically captured a local snapshot with no manual save button.
    expect(screen.queryByRole("button", { name: "Save snapshot" })).toBeNull();
    expect(saveHistory).toHaveBeenCalled();

    const restoreButtons = await screen.findAllByRole("button", { name: "Restore" });
    fireEvent.click(restoreButtons[0]);
    const dialog = await screen.findByRole("dialog", { name: "Restore this snapshot?" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Restore" }));
    expect(await screen.findByText("Snapshot restored")).toBeTruthy();
  });

  test("applies route transition stage and resets scroll position on page switches", async () => {
    const scrollSpy = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    try {
      const { container } = renderApp();
      await screen.findByText("Current focus");

      const initialStage = container.querySelector<HTMLElement>("[data-route]");
      expect(initialStage?.dataset.route).toBe("dashboard");
      expect(scrollSpy).not.toHaveBeenCalled();

      await openPage("OKRs");
      const okrsStage = container.querySelector<HTMLElement>("[data-route]");
      expect(okrsStage?.dataset.route).toBe("okrs");
      expect(okrsStage?.className).toContain("routeStageEnter");
      expect(scrollSpy).toHaveBeenCalledWith(0, 0);
    } finally {
      scrollSpy.mockRestore();
    }
  });
});
