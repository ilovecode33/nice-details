import { describe, expect, test } from "vitest";
import { toggleReducer } from "./toggle";

describe("toggleReducer", () => {
  test("flips checked", () => {
    expect(toggleReducer({ checked: false }, { type: "toggle" })).toEqual({ checked: true });
    expect(toggleReducer({ checked: true }, { type: "toggle" })).toEqual({ checked: false });
  });
});
