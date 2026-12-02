import { describe, expect, test } from "vitest";
import { prefetchLazyViews } from "./prefetch";

describe("prefetchLazyViews", () => {
  test("warms the lazy views without throwing", async () => {
    await expect(prefetchLazyViews("en")).resolves.toBeUndefined();
  });
});
