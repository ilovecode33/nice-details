import { describe, expect, test, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { acceptPrivacy, createSampleState } from "@ilovecode33/okr-shared";
import * as browserExport from "@ilovecode33/browser-export";
import type { OkrStorage } from "./storage";
import { ALL_PERIODS, useOkrStore } from "./useOkrStore";

function createFakeStorage(overrides: Partial<OkrStorage> = {}): OkrStorage {
  return {
    load: async () => createSampleState(),
    save: async () => {},
    loadView: async () => null,
    saveView: async () => {},
    loadSyncRoom: async () => ({ room: "r1", role: "host", key: "k1" }),
    saveSyncRoom: async () => {},
    clearSyncRoom: async () => {},
    loadDeviceName: async () => "Laptop",
    saveDeviceName: async () => {},
    loadOnboarding: async () => ({ status: "ok", value: acceptPrivacy() }),
    saveOnboarding: async () => {},
    close: () => {},
    destroy: async () => {},
    ...overrides,
  };
}

describe("useOkrStore", () => {
  test("surfaces load failures and recovers on retry", async () => {
    const load = vi
      .fn<OkrStorage["load"]>()
      .mockRejectedValueOnce(new Error("IndexedDB offline"))
      .mockResolvedValueOnce(createSampleState());
    const storage = createFakeStorage({ load });

    const { result } = renderHook(() => useOkrStore(storage));
    await waitFor(() => expect(result.current.loadError).toBe("IndexedDB offline"));

    act(() => {
      result.current.retryLoad();
    });
    await waitFor(() => expect(result.current.state).not.toBeNull());
    expect(result.current.loadError).toBeNull();
  });

  test("records save errors and preserves unchanged KR timestamps when editing", async () => {
    const sample = createSampleState();
    const originalUpdatedAt = sample.objectives[0].keyResults[0].updatedAt;
    const save = vi
      .fn<OkrStorage["save"]>()
      .mockRejectedValueOnce(new Error("Quota exceeded"))
      .mockResolvedValue();
    const storage = createFakeStorage({ load: async () => sample, save });

    const { result } = renderHook(() => useOkrStore(storage));
    await waitFor(() => expect(result.current.state).not.toBeNull());

    const editedObjective = {
      ...sample.objectives[0],
      title: "Updated objective title",
      keyResults: sample.objectives[0].keyResults.map((kr, index) =>
        index === 1 ? { ...kr, current: kr.target } : kr,
      ),
    };

    act(() => {
      result.current.saveObjective(editedObjective);
    });

    await waitFor(() => expect(result.current.saveError).toBe("Quota exceeded"));
    const saved = result.current.objectives[0];
    expect(saved.keyResults[0].updatedAt).toBe(originalUpdatedAt ?? sample.objectives[0].updatedAt);
    expect(saved.keyResults[1].updatedAt).not.toBe(
      sample.objectives[0].keyResults[1].updatedAt ?? sample.objectives[0].updatedAt,
    );

    act(() => {
      result.current.updateKeyResult(saved.id, saved.keyResults[0].id, saved.keyResults[0].target);
    });
    await waitFor(() => expect(result.current.saveError).toBeNull());
    expect(result.current.objectives[0].keyResults[0].current).toBe(saved.keyResults[0].target);

    act(() => {
      result.current.removeObjective(saved.id);
    });
    expect(result.current.objectives.some((item) => item.id === saved.id)).toBe(false);

    act(() => {
      result.current.resetToSample();
    });
    await waitFor(() => expect(result.current.saveError).toBeNull());
    expect(result.current.period).toBe(ALL_PERIODS);
    expect(result.current.sort).toBe("updated");
  });

  test("exports backup and handles export failures cleanly", async () => {
    const downloadSpy = vi.spyOn(browserExport, "downloadBlob").mockImplementation(() => {});
    const storage = createFakeStorage();

    const { result } = renderHook(() => useOkrStore(storage));
    await waitFor(() => expect(result.current.state).not.toBeNull());

    expect(await result.current.exportBackup("1.2.3")).toBe(true);
    expect(downloadSpy).toHaveBeenCalledOnce();

    downloadSpy.mockImplementationOnce(() => {
      throw new Error("Blocked download");
    });
    expect(await result.current.exportBackup("1.2.3")).toBe(false);
    downloadSpy.mockRestore();
  });

  test("updates user profile name, sync room helpers, and welcomes new users", async () => {
    const saveOnboarding = vi.fn<OkrStorage["saveOnboarding"]>(async () => {});
    const storage = createFakeStorage({
      loadOnboarding: async () => ({ status: "none" }),
      saveOnboarding,
    });

    const { result } = renderHook(() => useOkrStore(storage));
    await waitFor(() => expect(result.current.showWelcome).toBe(true));

    await act(async () => {
      await result.current.acceptWelcome();
    });
    expect(result.current.showWelcome).toBe(false);
    expect(saveOnboarding).toHaveBeenCalledOnce();

    expect(result.current.saveUserName("   ")).toEqual({ changed: false, normalized: "" });
    expect(result.current.saveUserName("  Ada Lovelace  ")).toEqual({
      changed: true,
      normalized: "Ada Lovelace",
    });
    await waitFor(() => expect(result.current.sharedName).toBe("Ada Lovelace"));

    expect(await result.current.loadStoredRoom()).toEqual({ room: "r1", role: "host", key: "k1" });
    expect(await result.current.loadStoredDeviceName()).toBe("Laptop");
  });

  test("automatically captures local snapshots on every state update and sync replacement", async () => {
    const sample = createSampleState();
    const saveHistory = vi.fn(async () => {});
    const storage = createFakeStorage({
      load: async () => sample,
      loadHistory: async () => [],
      saveHistory,
    });

    const { result } = renderHook(() => useOkrStore(storage));
    await waitFor(() => expect(result.current.state).not.toBeNull());
    expect(result.current.history).toHaveLength(0);

    // Updating a key result automatically snapshots the previous state.
    const firstObj = sample.objectives[0];
    const firstKr = firstObj.keyResults[0];
    act(() => {
      result.current.updateKeyResult(firstObj.id, firstKr.id, firstKr.current + 1);
    });
    await waitFor(() => expect(result.current.history).toHaveLength(1));
    expect(result.current.history[0]?.reason).toBe("edit");
    expect(result.current.history[0]?.state.objectives[0].keyResults[0].current).toBe(
      firstKr.current,
    );

    // Incoming sync state automatically snapshots before applying the remote update.
    const syncedState = {
      ...result.current.state!,
      profile: { name: "Remote Peer", updatedAt: "2026-12-08T12:00:00.000Z" },
    };
    act(() => {
      result.current.replaceState(syncedState, "sync");
    });
    await waitFor(() => expect(result.current.history).toHaveLength(2));
    expect(result.current.history[0]?.reason).toBe("sync");
    expect(saveHistory).toHaveBeenCalled();

    // Restoring the earliest snapshot brings back the original KR value and records a restore snapshot.
    const earliest = result.current.history.at(-1)!;
    act(() => {
      result.current.restoreHistory(earliest);
    });
    await waitFor(() => expect(result.current.history).toHaveLength(3));
    expect(result.current.history[0]?.reason).toBe("restore");
    expect(result.current.objectives[0].keyResults[0].current).toBe(firstKr.current);
  });
});
