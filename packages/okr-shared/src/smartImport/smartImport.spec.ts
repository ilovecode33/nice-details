import { describe, expect, test } from "vitest";
import { formatActiveOkrsPrompt } from "../aiPrompt";
import type { OKRState } from "../types";
import {
  extractJsonFromText,
  filterSmartImportPlan,
  planSmartImport,
  smartImportChangeKey,
} from "./index";

const BASE_STATE: OKRState = {
  version: 2,
  objectives: [
    {
      id: "obj-1",
      title: "Ship mobile experience",
      note: "Focus on core daily flows.",
      period: "2026 Q4",
      startDate: "2026-10-01",
      endDate: "2026-12-31",
      keyResults: [
        {
          id: "kr-1",
          title: "Core screens ready",
          description: "Verified at 375px",
          start: 0,
          target: 10,
          current: 6,
          weight: 5,
          step: 2,
          updatedAt: "2026-11-01T00:00:00.000Z",
        },
        {
          id: "kr-2",
          title: "Lighthouse score",
          start: 70,
          target: 90,
          current: 80,
          weight: 5,
          updatedAt: "2026-11-02T00:00:00.000Z",
        },
      ],
      createdAt: "2026-10-01T00:00:00.000Z",
      updatedAt: "2026-11-02T00:00:00.000Z",
    },
    {
      id: "obj-2",
      title: "Retire legacy docs",
      note: "",
      period: "2026 Q4",
      startDate: "2026-10-01",
      endDate: "2026-12-31",
      keyResults: [],
      createdAt: "2026-10-01T00:00:00.000Z",
      updatedAt: "2026-11-01T00:00:00.000Z",
    },
  ],
  profile: { name: "Alex", updatedAt: "2026-10-01T00:00:00.000Z" },
};

function makeIdFactory() {
  let count = 0;
  return () => `gen-${++count}`;
}

describe("extractJsonFromText", () => {
  test("parses plain JSON, fenced JSON blocks, and JSON embedded in prose", () => {
    expect(extractJsonFromText("")).toEqual({ ok: false, code: "empty" });
    expect(extractJsonFromText("not json at all")).toEqual({ ok: false, code: "invalidJson" });

    const direct = extractJsonFromText('{"operations": []}');
    expect(direct).toEqual({ ok: true, value: { operations: [] } });

    const fenced = extractJsonFromText(
      'Here is my suggestion:\n```json\n{\n  "operations": [{ "action": "delete", "id": "obj-2" }]\n}\n```\nHope this helps!',
    );
    expect(fenced).toEqual({
      ok: true,
      value: { operations: [{ action: "delete", id: "obj-2" }] },
    });

    const embedded = extractJsonFromText(
      'Suggestion: { "operations": [{ "action": "delete", "id": "obj-2" }] } — apply when ready.',
    );
    expect(embedded).toEqual({
      ok: true,
      value: { operations: [{ action: "delete", id: "obj-2" }] },
    });
  });

  test("prefers a fenced json block containing operations over earlier non-json blocks", () => {
    const text = [
      "```txt",
      "plain notes",
      "```",
      "```json",
      '{"operations": [{"action": "delete", "id": "obj-2"}]}',
      "```",
    ].join("\n");
    expect(extractJsonFromText(text)).toEqual({
      ok: true,
      value: { operations: [{ action: "delete", id: "obj-2" }] },
    });
  });
  test("handles escaped quotes inside embedded JSON and non-operations fallback objects", () => {
    const escaped = extractJsonFromText(
      'Prefix {"operations":[{"action":"create","title":"Say \\"hello\\""}]} suffix',
    );
    expect(escaped).toEqual({
      ok: true,
      value: { operations: [{ action: "create", title: 'Say "hello"' }] },
    });

    const fallback = extractJsonFromText('Only metadata: {"foo": 1}');
    expect(fallback).toEqual({ ok: true, value: { foo: 1 } });
  });
});

describe("planSmartImport", () => {
  test("plans create, update (with KR add/update/delete), and delete with tombstones", () => {
    const payload = JSON.stringify({
      operations: [
        {
          action: "create",
          title: "Strengthen onboarding",
          note: "Focus on first 5 minutes.",
          startDate: "2026-12-01",
          endDate: "2027-02-28",
          keyResults: [
            {
              title: "Completion rate (%)",
              description: "Measured in funnel",
              start: 40,
              target: 85,
              current: 50,
              weight: 8,
              step: 5,
            },
          ],
        },
        {
          action: "update",
          id: "obj-1",
          title: "Ship polished mobile experience",
          note: "",
          endDate: "2027-01-15",
          keyResults: [
            {
              action: "update",
              id: "kr-1",
              target: 12,
              current: 8,
              description: "",
            },
            {
              action: "delete",
              id: "kr-2",
            },
            {
              action: "add",
              title: "Crash-free sessions (%)",
              target: 99,
              current: 95,
              weight: 12, // clamped to 10
            },
          ],
        },
        {
          action: "delete",
          id: "obj-2",
        },
      ],
    });

    const result = planSmartImport(
      BASE_STATE,
      `Here are the changes:\n\`\`\`json\n${payload}\n\`\`\``,
      {
        now: "2026-12-06T12:00:00.000Z",
        createId: makeIdFactory(),
      },
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const { plan } = result;
    expect(plan.summary).toEqual({
      createdObjectives: 1,
      updatedObjectives: 1,
      deletedObjectives: 1,
      addedKeyResults: 2,
      updatedKeyResults: 1,
      deletedKeyResults: 1,
    });

    // Verify nextState
    expect(plan.nextState.profile).toEqual(BASE_STATE.profile);
    expect(plan.nextState.objectives.map((o) => o.id)).toEqual(["obj-1", "gen-2"]);

    const updatedObj = plan.nextState.objectives[0];
    expect(updatedObj.title).toBe("Ship polished mobile experience");
    expect(updatedObj.note).toBe("");
    expect(updatedObj.endDate).toBe("2027-01-15");
    expect(updatedObj.period).toBe("2026 Q4");
    expect(updatedObj.updatedAt).toBe("2026-12-06T12:00:00.000Z");
    expect(updatedObj.keyResults).toEqual([
      {
        id: "kr-1",
        title: "Core screens ready",
        start: 0,
        target: 12,
        current: 8,
        weight: 5,
        step: 2,
        updatedAt: "2026-12-06T12:00:00.000Z",
      },
      {
        id: "gen-3",
        title: "Crash-free sessions (%)",
        start: 0,
        target: 99,
        current: 95,
        weight: 10,
        step: 5,
        updatedAt: "2026-12-06T12:00:00.000Z",
      },
    ]);

    const createdObj = plan.nextState.objectives[1];
    expect(createdObj.title).toBe("Strengthen onboarding");
    expect(createdObj.period).toBe("2026 Q4");
    expect(createdObj.keyResults).toHaveLength(1);
    expect(createdObj.keyResults[0]?.id).toBe("gen-1");

    // Verify tombstones for sync
    expect(plan.nextState.deleted).toEqual({
      objectives: { "obj-2": "2026-12-06T12:00:00.000Z" },
      keyResults: { "obj-1/kr-2": "2026-12-06T12:00:00.000Z" },
    });

    // Verify preview diff fields
    const updateChange = plan.changes.find((c) => c.kind === "update");
    expect(updateChange?.kind).toBe("update");
    if (updateChange?.kind !== "update") throw new Error("expected update change");
    expect(updateChange.fields).toEqual([
      {
        field: "title",
        before: "Ship mobile experience",
        after: "Ship polished mobile experience",
      },
      { field: "note", before: "Focus on core daily flows.", after: "" },
      {
        field: "dates",
        beforeStart: "2026-10-01",
        beforeEnd: "2026-12-31",
        afterStart: "2026-10-01",
        afterEnd: "2027-01-15",
      },
    ]);
    expect(updateChange.keyResults.map((k) => k.kind)).toEqual(["update", "delete", "add"]);
  });

  test("preserves untouched KR timestamps and supports top-level array and aliases", () => {
    const payload = JSON.stringify([
      {
        action: "edit",
        id: "obj-1",
        changes: { title: "Ship mobile v2" },
        keyResults: [{ id: "kr-1", current: 7 }],
      },
    ]);

    const result = planSmartImport(BASE_STATE, payload, {
      now: "2026-12-06T12:00:00.000Z",
      createId: makeIdFactory(),
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const obj = result.plan.nextState.objectives[0];
    expect(obj.keyResults[0]?.updatedAt).toBe("2026-12-06T12:00:00.000Z");
    expect(obj.keyResults[1]?.updatedAt).toBe("2026-11-02T00:00:00.000Z");
  });

  test("defaults dates from period or today when creating without explicit dates", () => {
    const payload = JSON.stringify({
      operations: [
        { action: "create", title: "Default dates" },
        { action: "create", title: "Period dates", period: "2027 Q1" },
      ],
    });
    const result = planSmartImport(BASE_STATE, payload, {
      now: "2026-12-06T12:00:00.000Z",
      createId: makeIdFactory(),
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const [, , first, second] = result.plan.nextState.objectives;
    expect(first?.startDate).toBe("2026-12-06");
    expect(first?.endDate).toBe("2027-02-06");
    expect(second?.startDate).toBe("2027-01-01");
    expect(second?.endDate).toBe("2027-03-31");
  });

  test("reports detailed validation issues for unknown IDs, bad dates, duplicates, and no-ops", () => {
    expect(planSmartImport(BASE_STATE, "{}")).toEqual({
      ok: false,
      issues: [{ code: "invalidFormat" }],
    });

    expect(planSmartImport(BASE_STATE, '{"operations": []}')).toEqual({
      ok: false,
      issues: [{ code: "emptyOperations" }],
    });

    const bad = planSmartImport(
      BASE_STATE,
      JSON.stringify({
        operations: [
          { action: "update", id: "missing-obj", title: "Nope" },
          { action: "create", title: "", startDate: "2026-02-31" },
          {
            action: "create",
            title: "Bad order",
            startDate: "2026-12-10",
            endDate: "2026-12-01",
          },
          {
            action: "update",
            id: "obj-1",
            keyResults: [
              { action: "update", id: "kr-missing", target: 50 },
              { action: "update", id: "kr-1", target: "fifty" },
            ],
          },
          { action: "delete", id: "obj-1" },
        ],
      }),
    );

    expect(bad.ok).toBe(false);
    if (bad.ok) throw new Error("expected validation errors");
    const codes = bad.issues.map((i) => i.code);
    expect(codes).toContain("objectiveNotFound");
    expect(codes).toContain("missingTitle");
    expect(codes).toContain("invalidDateOrder");
    expect(codes).toContain("keyResultNotFound");
    expect(codes).toContain("invalidNumber");
    expect(codes).toContain("duplicateObjectiveTarget");

    const noOp = planSmartImport(
      BASE_STATE,
      JSON.stringify({
        operations: [{ action: "update", id: "obj-1", title: "Ship mobile experience" }],
      }),
    );
    expect(noOp).toEqual({ ok: false, issues: [{ code: "noChanges" }] });
  });

  test("AI prompt template exposes real IDs that round-trip cleanly into planSmartImport", () => {
    const prompt = formatActiveOkrsPrompt(BASE_STATE.objectives, { now: "2026-12-06" });
    expect(prompt).toContain("`obj-1`");
    expect(prompt).toContain("`kr-1`");
    expect(prompt).toContain("`kr-2`");

    // Simulate an LLM reading those IDs from the prompt and returning JSON
    const llmReply = [
      "I reviewed your OKRs and recommend raising the target on KR 1.",
      "```json",
      JSON.stringify({
        operations: [
          {
            action: "update",
            id: "obj-1",
            keyResults: [{ action: "update", id: "kr-1", target: 15 }],
          },
        ],
      }),
      "```",
    ].join("\n");

    const planned = planSmartImport(BASE_STATE, llmReply, { now: "2026-12-06T12:00:00.000Z" });
    expect(planned.ok).toBe(true);
    if (!planned.ok) throw new Error("expected valid plan");
    expect(planned.plan.nextState.objectives[0]?.keyResults[0]?.target).toBe(15);
  });

  test("covers date/KR defaults and exhaustive validation branches", () => {
    // Unparseable raw text
    expect(planSmartImport(BASE_STATE, "not json")).toEqual({
      ok: false,
      issues: [{ code: "invalidJson" }],
    });

    // Create with only startDate or only endDate, plus KR updates on title/start/weight/step
    const partialDates = planSmartImport(
      BASE_STATE,
      JSON.stringify({
        operations: [
          { action: "create", title: "Only start", startDate: "2026-12-01" },
          { action: "create", title: "Only end", endDate: "2027-01-15" },
          {
            action: "update",
            id: "obj-1",
            startDate: "2026-10-05",
            keyResults: [
              {
                action: "update",
                id: "kr-1",
                title: "Renamed KR",
                start: 1,
                weight: 7,
                step: 10,
              },
            ],
          },
        ],
      }),
      { now: "2026-12-06T12:00:00.000Z", createId: makeIdFactory() },
    );
    expect(partialDates.ok).toBe(true);
    if (!partialDates.ok) throw new Error("expected ok");
    const krUpdated = partialDates.plan.nextState.objectives[0]?.keyResults[0];
    expect(krUpdated?.title).toBe("Renamed KR");
    expect(krUpdated?.start).toBe(1);
    expect(krUpdated?.weight).toBe(7);
    expect(krUpdated?.step).toBe(10);

    // Exhaustive invalid operation shapes
    const invalid = planSmartImport(
      BASE_STATE,
      JSON.stringify({
        operations: [
          "not-an-object",
          { action: "explode" },
          { action: "update", title: "Missing ID" },
          { action: "create", title: "Bad start", startDate: "2026-02-30" },
          { action: "create", title: "Bad end", endDate: "not-a-date" },
          { action: "create", title: "Bad KR list", keyResults: "nope" },
          { action: "create", title: "Bad KR item", keyResults: ["bad", { title: "" }] },
          {
            action: "update",
            id: "obj-1",
            title: "",
            startDate: "bad",
            endDate: "bad",
            keyResults: "not-array",
          },
          {
            action: "update",
            id: "obj-2",
            startDate: "2026-12-20",
            endDate: "2026-12-01",
            keyResults: ["bad-kr", { action: "weird", id: "x" }, { action: "delete" }],
          },
        ],
      }),
    );
    expect(invalid.ok).toBe(false);
    if (invalid.ok) throw new Error("expected errors");
    const codes = invalid.issues.map((i) => i.code);
    expect(codes).toContain("invalidOperation");
    expect(codes).toContain("unknownAction");
    expect(codes).toContain("missingObjectiveId");
    expect(codes).toContain("invalidDate");
    expect(codes).toContain("invalidDateOrder");
    expect(codes).toContain("invalidKeyResults");
    expect(codes).toContain("invalidKeyResultAction");
    expect(codes).toContain("missingKeyResultId");
    expect(codes).toContain("missingTitle");

    // Duplicate KR target and blank KR title on update
    const krDup = planSmartImport(
      BASE_STATE,
      JSON.stringify({
        operations: [
          {
            action: "update",
            id: "obj-1",
            keyResults: [
              { action: "update", id: "kr-1", title: "" },
              { action: "delete", id: "kr-1" },
            ],
          },
        ],
      }),
    );
    expect(krDup.ok).toBe(false);
    if (krDup.ok) throw new Error("expected kr duplicate error");
    expect(krDup.issues.map((i) => i.code)).toContain("duplicateKeyResultTarget");
    expect(krDup.issues.map((i) => i.code)).toContain("missingTitle");
  });

  test("filterSmartImportPlan rebuilds state and tombstones for only selected changes", () => {
    const planned = planSmartImport(
      BASE_STATE,
      JSON.stringify({
        operations: [
          { action: "create", title: "Brand new", startDate: "2026-12-01", endDate: "2027-02-01" },
          {
            action: "update",
            id: "obj-1",
            title: "Updated obj-1",
            keyResults: [{ action: "delete", id: "kr-2" }],
          },
          { action: "delete", id: "obj-2" },
        ],
      }),
      { now: "2026-12-06T12:00:00.000Z", createId: makeIdFactory() },
    );
    expect(planned.ok).toBe(true);
    if (!planned.ok) throw new Error("expected plan");

    expect(filterSmartImportPlan(BASE_STATE, planned.plan, new Set())).toBeNull();

    const updateKey = smartImportChangeKey(planned.plan.changes[1]);
    const onlyUpdate = filterSmartImportPlan(BASE_STATE, planned.plan, new Set([updateKey]));
    expect(onlyUpdate).not.toBeNull();
    if (!onlyUpdate) throw new Error("expected filtered plan");
    expect(onlyUpdate.summary).toEqual({
      createdObjectives: 0,
      updatedObjectives: 1,
      deletedObjectives: 0,
      addedKeyResults: 0,
      updatedKeyResults: 0,
      deletedKeyResults: 1,
    });
    // obj-2 was NOT selected for deletion, so it stays intact and has no tombstone
    expect(onlyUpdate.nextState.objectives.map((o) => o.id)).toEqual(["obj-1", "obj-2"]);
    expect(onlyUpdate.nextState.deleted?.objectives).toBeUndefined();
    expect(onlyUpdate.nextState.deleted?.keyResults?.["obj-1/kr-2"]).toBeTruthy();

    const allKeys = new Set(planned.plan.changes.map(smartImportChangeKey));
    const allSelected = filterSmartImportPlan(BASE_STATE, planned.plan, allKeys);
    expect(allSelected?.summary.createdObjectives).toBe(1);
    expect(allSelected?.summary.deletedObjectives).toBe(1);
    expect(allSelected?.nextState.deleted?.objectives?.["obj-2"]).toBeTruthy();
  });
});
