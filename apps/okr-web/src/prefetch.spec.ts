import { describe, expect, test } from "bun:test";
import { prefetchLazyViews } from "./prefetch";

describe("prefetchLazyViews", () => {
  test("warms the lazy views without throwing", async () => {
    await expect(Promise.resolve(prefetchLazyViews("en"))).resolves.toBeUndefined();
  });
});
