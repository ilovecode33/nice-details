import { describe, expect, test } from "vitest";
import { collectPeriods } from "./math";
import { createSampleState } from "./sample";
import { acceptPrivacy } from "./onboarding";
import {
  ALL_PERIODS,
  createInitialStoreSnapshot,
  okrStoreMachine,
  reduceOkrStore,
} from "./storeMachine";

describe("okrStoreMachine", () => {
  test("transitions loading -> error -> loading -> ready and validates saved view periods", () => {
    let snap = createInitialStoreSnapshot();
    expect(snap.status).toBe("loading");

    // Mutations before load completes are ignored safely.
    const unchanged = reduceOkrStore(snap, { type: "setPeriod", period: "2026-Q1" });
    expect(unchanged).toBe(snap);

    snap = reduceOkrStore(snap, { type: "loadFailed", error: "Offline" });
    expect(snap.status).toBe("error");
    expect(snap.context.loadError).toBe("Offline");

    snap = reduceOkrStore(snap, { type: "retry" });
    expect(snap.status).toBe("loading");
    expect(snap.context.attempt).toBe(1);
    expect(snap.context.loadError).toBeNull();

    const sample = createSampleState();
    const validPeriod = collectPeriods(sample.objectives)[0] ?? ALL_PERIODS;
    snap = reduceOkrStore(snap, {
      type: "loadSucceeded",
      state: sample,
      view: { period: "9999-Q9", sort: "progress" },
      onboarding: { status: "ok", value: acceptPrivacy() },
    });
    expect(snap.status).toBe("ready");
    expect(snap.context.period).toBe(ALL_PERIODS);
    expect(snap.context.sort).toBe("progress");
    expect(snap.context.stateRevision).toBe(0);
    expect(snap.context.viewRevision).toBe(0);

    snap = reduceOkrStore(snap, { type: "setPeriod", period: validPeriod });
    expect(snap.context.period).toBe(validPeriod);
    expect(snap.context.viewRevision).toBe(1);

    snap = reduceOkrStore(snap, { type: "setSort", sort: "title" });
    expect(snap.context.sort).toBe("title");
    expect(snap.context.viewRevision).toBe(2);

    const remote = createSampleState();
    snap = reduceOkrStore(snap, { type: "replaceState", state: remote });
    expect(snap.context.state).toBe(remote);
    expect(snap.context.stateRevision).toBe(1);
  });

  test("preserves unchanged KR timestamps on saveObjective and tracks save errors", () => {
    const sample = createSampleState();
    const first = sample.objectives[0];
    let snap = reduceOkrStore(createInitialStoreSnapshot(), {
      type: "loadSucceeded",
      state: sample,
      view: null,
      onboarding: { status: "none" },
    });

    snap = reduceOkrStore(snap, {
      type: "saveObjective",
      now: "2026-12-02T10:00:00.000Z",
      objective: {
        ...first,
        keyResults: first.keyResults.map((kr, idx) =>
          idx === 1 ? { ...kr, current: kr.target } : kr,
        ),
      },
    });

    const updated = snap.context.state?.objectives[0];
    expect(updated?.keyResults[0].updatedAt).toBe(first.keyResults[0].updatedAt ?? first.updatedAt);
    expect(updated?.keyResults[1].updatedAt).toBe("2026-12-02T10:00:00.000Z");
    expect(snap.context.stateRevision).toBe(1);

    snap = reduceOkrStore(snap, { type: "saveFailed", error: "Quota exceeded" });
    expect(snap.context.saveError).toBe("Quota exceeded");

    snap = reduceOkrStore(snap, { type: "saveSucceeded" });
    expect(snap.context.saveError).toBeNull();

    snap = reduceOkrStore(snap, { type: "saveFailed", error: "Temporary" });
    snap = reduceOkrStore(snap, { type: "resetToSample" });
    expect(snap.context.saveError).toBeNull();
    expect(snap.context.period).toBe(ALL_PERIODS);
    expect(snap.context.sort).toBe("updated");
    expect(snap.context.stateRevision).toBe(2);
    expect(snap.context.viewRevision).toBe(1);
  });

  test("updates key result, profile name, onboarding consent, and handles loadReset", () => {
    const sample = createSampleState();
    let snap = reduceOkrStore(createInitialStoreSnapshot(), {
      type: "loadSucceeded",
      state: sample,
      view: null,
      onboarding: { status: "none" },
    });

    const record = acceptPrivacy();
    snap = reduceOkrStore(snap, { type: "acceptWelcome", record });
    expect(snap.context.onboarding).toEqual({ status: "ok", value: record });

    const obj = sample.objectives[0];
    snap = reduceOkrStore(snap, {
      type: "updateKeyResult",
      objectiveId: obj.id,
      krId: obj.keyResults[0].id,
      current: 42,
      now: "2026-12-02T11:00:00.000Z",
    });
    expect(snap.context.state?.objectives[0].keyResults[0].current).toBe(42);

    const noNameChange = reduceOkrStore(snap, {
      type: "saveUserName",
      name: "",
      now: "2026-12-02T11:05:00.000Z",
    });
    expect(noNameChange).toBe(snap);

    snap = reduceOkrStore(snap, {
      type: "saveUserName",
      name: "Ada",
      now: "2026-12-02T11:05:00.000Z",
    });
    expect(snap.context.state?.profile?.name).toBe("Ada");

    snap = reduceOkrStore(snap, { type: "removeObjective", id: obj.id });
    expect(snap.context.state?.objectives.some((item) => item.id === obj.id)).toBe(false);

    const fresh = okrStoreMachine.transition("error", snap.context, { type: "loadReset" });
    expect(fresh.state).toBe("loading");
    expect(fresh.context.state).toBeNull();
  });
});
