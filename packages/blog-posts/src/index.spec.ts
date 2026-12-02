import { describe, expect, test } from "vitest";
import * as api from "./index";

describe("public entry", () => {
  test("exports the post catalog and parsing helpers", () => {
    for (const name of [
      "POSTS",
      "findPost",
      "buildPost",
      "createPostCatalog",
      "extractPostTitle",
      "findPostIn",
      "shortExcerpt",
    ]) {
      expect(api).toHaveProperty(name);
    }
  });
});
