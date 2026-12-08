import { describe, expect, test } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useAppNavigation } from "./useAppNavigation";

const t = ((key: string) => key) as Parameters<typeof useAppNavigation>[0]["t"];

describe("useAppNavigation", () => {
  test("returns to the originating page when opening a journal entry from OKRs", () => {
    const { result } = renderHook(() => useAppNavigation({ sharedName: "", locale: "en", t }));

    act(() => result.current.goToPage("okrs"));
    expect(result.current.breadcrumbs).toEqual([]);

    act(() => result.current.openJournalEntry("entry-1"));
    expect(result.current.page).toBe("journal");
    expect(result.current.journalEditingId).toBe("entry-1");
    expect(result.current.canGoBack).toBe(true);
    expect(result.current.breadcrumbs.map((item) => item.label)).toEqual([
      "nav.okrs",
      "nav.journal",
      "journal.editor.editTitle",
    ]);

    act(() => result.current.goBack());
    expect(result.current.page).toBe("okrs");
    expect(result.current.journalEditingId).toBeNull();
    expect(result.current.canGoBack).toBe(false);
    expect(result.current.breadcrumbs).toEqual([]);
  });

  test("builds settings subpage breadcrumbs and returns to settings home", () => {
    const { result } = renderHook(() => useAppNavigation({ sharedName: "", locale: "en", t }));

    act(() => result.current.goToPage("settings"));
    act(() => result.current.setSettingsSubpage("privacy"));
    expect(result.current.canGoBack).toBe(true);
    expect(result.current.breadcrumbs.map((item) => item.label)).toEqual([
      "nav.settings",
      "privacy.title",
    ]);

    act(() => result.current.goBack());
    expect(result.current.page).toBe("settings");
    expect(result.current.settingsSubpage).toBe("home");
    expect(result.current.canGoBack).toBe(false);
  });
});
