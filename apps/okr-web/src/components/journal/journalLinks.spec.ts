import { describe, expect, test } from "vitest";
import type { Objective } from "@ilovecode33/okr-shared";
import {
  fromEditorReference,
  linksFromEditorReferences,
  resolveJournalLink,
  resolveReferenceLabel,
  toEditorReference,
} from "./journalLinks";

const objectives: Objective[] = [
  {
    id: "obj-1",
    title: "Launch v2",
    note: "",
    period: "2026 Q4",
    startDate: "2026-10-01",
    endDate: "2026-12-31",
    keyResults: [
      {
        id: "kr-1",
        title: "95% test coverage",
        start: 0,
        target: 95,
        current: 50,
        weight: 5,
      },
    ],
    createdAt: "2026-10-01T00:00:00.000Z",
    updatedAt: "2026-10-01T00:00:00.000Z",
  },
];

describe("journalLinks", () => {
  test("round-trips Objective and KeyResult references", () => {
    const objRef = toEditorReference({ type: "objective", objectiveId: "obj-1" }, "O: Launch v2");
    expect(fromEditorReference(objRef)).toEqual({ type: "objective", objectiveId: "obj-1" });

    const krRef = toEditorReference(
      { type: "keyResult", objectiveId: "obj-1", keyResultId: "kr-1" },
      "KR: 95% test coverage",
    );
    expect(fromEditorReference(krRef)).toEqual({
      type: "keyResult",
      objectiveId: "obj-1",
      keyResultId: "kr-1",
    });

    expect(linksFromEditorReferences([objRef, krRef, objRef])).toEqual([
      { type: "objective", objectiveId: "obj-1" },
      { type: "keyResult", objectiveId: "obj-1", keyResultId: "kr-1" },
    ]);
  });

  test("resolves live titles and falls back gracefully when deleted", () => {
    expect(
      resolveJournalLink({ type: "objective", objectiveId: "obj-1" }, objectives, "Removed OKR"),
    ).toMatchObject({ label: "O: Launch v2", missing: false });

    expect(
      resolveJournalLink({ type: "objective", objectiveId: "gone" }, objectives, "Removed OKR"),
    ).toMatchObject({ label: "Removed OKR", missing: true });

    expect(
      resolveReferenceLabel(
        { kind: "keyResult", id: "obj-1/kr-1", label: "Old title" },
        objectives,
      ),
    ).toBe("KR: 95% test coverage");
    expect(
      resolveReferenceLabel(
        { kind: "keyResult", id: "obj-1/gone", label: "Old title" },
        objectives,
      ),
    ).toBeNull();
  });
});
